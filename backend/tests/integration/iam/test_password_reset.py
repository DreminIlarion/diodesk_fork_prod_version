from datetime import timedelta
from unittest.mock import AsyncMock
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

import pytest
from ddf.application.events import deserialize_event

from src.iam.domain.events import PasswordResetRequested
from src.iam.domain.exceptions import UnauthorizedError
from src.iam.domain.services import create_admin
from src.iam.domain.vo import Email
from src.iam.infra.models import PasswordResetOrm
from src.iam.infra.repos import SqlUserRepository
from src.iam.password_reset import InvalidResetToken, PasswordResetService
from src.iam.security import check_token_version, hash_password_async, validate_token
from src.iam.services import AuthService, create_tokens_for_user
from src.shared.utils.time import current_datetime

pytestmark = [pytest.mark.integration, pytest.mark.asyncio]


async def test_reset_is_single_use_and_revokes_both_tokens(session):
    repo = SqlUserRepository(session)
    old_password = uuid4().hex[:24]
    user = create_admin(
        Email(f"{uuid4().hex}@example.com"), await hash_password_async(old_password)
    )
    await repo.create(user)
    await session.commit()
    tokens = create_tokens_for_user(user)
    outbox, mail = AsyncMock(), AsyncMock()
    service = PasswordResetService(session, outbox, mail)
    await service.request(user.email.value)
    (message,) = outbox.save_all.await_args.args[0]
    event = deserialize_event(message.type, message.payload)
    await service.send_link(event)
    await service.send_link(event)
    mail.send.assert_awaited_once()
    url = mail.send.await_args.kwargs["context"]["reset_url"]
    (token,) = parse_qs(urlsplit(url).fragment)["token"]
    assert token not in str(message.payload)
    assert (await session.get(PasswordResetOrm, event.event_id)).token_hash != token
    assert await service.validate(token) == user.id
    new_password = uuid4().hex[:24]
    await service.reset(token, new_password)
    with pytest.raises(InvalidResetToken):
        await service.reset(token, old_password)
    with pytest.raises(UnauthorizedError):
        check_token_version(
            validate_token(tokens.access_token), await repo.get_active_token_version(user.id)
        )

    blacklist = AsyncMock()
    blacklist.is_revoked.return_value = False
    auth = AuthService(session, repo, AsyncMock(), AsyncMock(), blacklist)
    with pytest.raises(UnauthorizedError):
        await auth.refresh_tokens(tokens.refresh_token)
    with pytest.raises(UnauthorizedError):
        await auth.authenticate(user.email.value, old_password)
    await auth.authenticate(user.email.value, new_password)
    await service.notify_change(event.event_id)
    assert mail.send.await_args.kwargs["template_name"] == "email/password_changed.html"


async def test_new_link_revokes_previous_and_expired_link_is_rejected(session):
    user = create_admin(Email(f"{uuid4().hex}@example.com"), uuid4().hex)
    await SqlUserRepository(session).create(user)
    await session.commit()
    mail = AsyncMock()
    service = PasswordResetService(session, AsyncMock(), mail)
    first = PasswordResetRequested(email=user.email.value)
    await service.send_link(first)
    url = mail.send.await_args.kwargs["context"]["reset_url"]
    (first_token,) = parse_qs(urlsplit(url).fragment)["token"]
    second = PasswordResetRequested(email=user.email.value)
    await service.send_link(second)
    await service.send_link(first)
    assert mail.send.await_count == 2
    url = mail.send.await_args.kwargs["context"]["reset_url"]
    (second_token,) = parse_qs(urlsplit(url).fragment)["token"]
    with pytest.raises(InvalidResetToken):
        await service.validate(first_token)
    assert await service.validate(second_token) == user.id
    row = await session.get(PasswordResetOrm, second.event_id)
    row.expires_at = current_datetime() - timedelta(seconds=1)
    await session.commit()
    with pytest.raises(InvalidResetToken):
        await service.validate(second_token)


async def test_no_mail_for_unknown_or_inactive_account(session):
    mail = AsyncMock()
    service = PasswordResetService(session, AsyncMock(), mail)
    user = create_admin(Email(f"{uuid4().hex}@example.com"), uuid4().hex)
    await service.send_link(PasswordResetRequested(email=user.email.value))
    user.is_active = False
    await SqlUserRepository(session).create(user)
    await session.commit()
    await service.send_link(PasswordResetRequested(email=user.email.value))
    mail.send.assert_not_awaited()
