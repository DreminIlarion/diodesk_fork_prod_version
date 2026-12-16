from unittest.mock import AsyncMock

import pytest

from src.iam.domain.vo import Username, UserRole
from src.iam.infra.models import UserOrm
from src.iam.infra.repos import SqlUserRepository
from src.iam.security import hash_password, validate_token
from src.iam.services import AuthService


@pytest.fixture
async def login_user(session):
    user = UserOrm(
        email="agent@example.com",
        username="support.one",
        roles=[UserRole.SUPPORT_AGENT],
        password_hash=hash_password("correct-password"),
        is_active=True,
    )
    session.add(user)
    await session.flush()
    return user


async def test_get_by_username_returns_none_for_unknown_username(session, login_user):
    repo = SqlUserRepository(session)

    assert await repo.get_by_username(Username("missing")) is None


async def test_email_and_username_authenticate_same_user(session, login_user):
    repo = SqlUserRepository(session)
    service = AuthService(
        uow=AsyncMock(),
        user_repo=repo,
        invitation_repo=AsyncMock(),
        counterparty_repo=AsyncMock(),
        token_store=AsyncMock(),
    )

    user = await repo.get_by_username(Username("support.one"))
    assert user is not None
    assert user.id == login_user.id
    assert user.username == Username("support.one")

    for credential in (login_user.email, " SUPPORT.One "):
        tokens = await service.authenticate(credential, "correct-password")
        access = validate_token(tokens.access_token)
        refresh = validate_token(tokens.refresh_token)
        assert access["sub"] == refresh["sub"] == str(login_user.id)
        assert access["email"] == login_user.email
        assert access["type"] == "access"
        assert refresh["type"] == "refresh"
