from datetime import timedelta
from unittest.mock import AsyncMock
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker

from src.crm.domain.entities import Counterparty
from src.crm.domain.vo import ContactPerson, CounterpartyType, Inn
from src.crm.infra.repos import SqlCounterpartyRepository
from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.exceptions import InvitationExpiredError, UserAlreadyRegisteredError
from src.iam.domain.vo import Email, FullName, UserRole
from src.iam.infra.repos import SqlInvitationRepository, SqlUserRepository
from src.iam.schemas import InvitationCreate, UserCreate
from src.iam.services import AuthService, InvitationService
from src.shared.domain.exceptions import AlreadyExistsError
from src.shared.schemas import Pagination
from src.shared.utils.time import current_datetime

pytestmark = [pytest.mark.integration, pytest.mark.asyncio]


def make_counterparty() -> Counterparty:
    return Counterparty(
        counterparty_type=CounterpartyType.INDIVIDUAL,
        name="Тестовый клиент",
        legal_name="Тестовый клиент",
        inn=Inn("123456789012"),
        email=f"counterparty-{uuid4().hex}@example.com",
        contact_persons=[ContactPerson(full_name=FullName("Иванов Иван"))],
    )


def make_services(session):
    counterparty_repo = SqlCounterpartyRepository(session)
    invitation_repo = SqlInvitationRepository(session)
    invitation_service = InvitationService(
        uow=session,
        user_repo=SqlUserRepository(session),
        invitation_repo=invitation_repo,
        counterparty_repo=counterparty_repo,
        mail_sender=AsyncMock(),
        outbox=AsyncMock(),
    )
    auth_service = AuthService(
        uow=session,
        user_repo=SqlUserRepository(session),
        invitation_repo=invitation_repo,
        counterparty_repo=counterparty_repo,
        token_store=AsyncMock(),
    )
    return counterparty_repo, invitation_repo, invitation_service, auth_service


def admin_subject() -> Subject:
    return Subject(id=uuid4(), type=SubjectType.USER, roles=[UserRole.ADMIN])


async def test_reinvite_after_expiry(session):
    _, invitation_repo, invitation_service, auth_service = make_services(session)
    data = InvitationCreate(
        email=f"reinvite-{uuid4().hex}@example.com", granted_roles={UserRole.SUPPORT_AGENT}
    )
    admin = admin_subject()
    first = await invitation_service.create(data, admin)
    expired = await invitation_repo.read(first.id)
    expired.expires_at = current_datetime() - timedelta(seconds=1)
    await invitation_repo.update(expired)
    await session.commit()

    replacement = await invitation_service.create(data, admin)
    assert replacement.id != first.id
    active = await invitation_repo.read(replacement.id)
    assert active.is_valid
    assert active.token != expired.token
    history = await invitation_repo.paginate(Pagination())
    assert [inv.id for inv in history.items[:2]] == [replacement.id, first.id]
    await invitation_service.send(replacement.id)
    mail = invitation_service.mail_sender.send.await_args.kwargs
    emailed_token, = parse_qs(urlsplit(mail["context"]["invite_url"]).query)["token"]
    assert emailed_token == active.token
    resend = await invitation_service.create(data, admin)
    assert resend.id == replacement.id

    user_data = UserCreate(password=uuid4().hex[:24])
    with pytest.raises(InvitationExpiredError):
        await auth_service.register(expired.token, user_data)
    await auth_service.register(emailed_token, user_data)
    assert (await invitation_repo.read(replacement.id)).is_used

    with pytest.raises(UserAlreadyRegisteredError):
        await invitation_service.create(data, admin)


@pytest.mark.parametrize("with_contact", [True, False])
async def test_registration_persists_optional_contact_link(session, engine, with_contact):
    counterparty_repo, invitation_repo, invitation_service, auth_service = make_services(session)
    counterparty = make_counterparty()
    await counterparty_repo.create(counterparty)
    await session.commit()
    contact_id = counterparty.contact_persons[0].id if with_contact else None
    email = f"invited-{uuid4().hex}@example.com"

    response = await invitation_service.create(
        InvitationCreate(
            email=email,
            granted_roles={UserRole.CUSTOMER},
            counterparty_id=counterparty.id,
            contactPersonId=contact_id,
        ),
        admin_subject(),
    )
    invitation = await invitation_repo.read(response.id)
    assert invitation.contact_person_id == contact_id

    await auth_service.register(
        invitation.token,
        UserCreate(password="TestPassword123", full_name="Иванов Иван"),
    )

    async with async_sessionmaker(engine, expire_on_commit=False)() as verify_session:
        stored_counterparty = await SqlCounterpartyRepository(verify_session).read(counterparty.id)
        stored_user = await SqlUserRepository(verify_session).get_by_email(Email(email))
        stored_invitation = await SqlInvitationRepository(verify_session).read(response.id)

    assert stored_user is not None
    assert stored_invitation.is_used is True
    assert stored_invitation.contact_person_id == contact_id
    assert stored_counterparty.contact_persons[0].user_id == (
        stored_user.id if with_contact else None
    )


async def test_registration_rejects_contact_linked_after_invitation(session, engine):
    counterparty_repo, invitation_repo, invitation_service, auth_service = make_services(session)
    counterparty = make_counterparty()
    await counterparty_repo.create(counterparty)
    await session.commit()
    contact_id = counterparty.contact_persons[0].id
    email = f"invited-{uuid4().hex}@example.com"

    response = await invitation_service.create(
        InvitationCreate(
            email=email,
            granted_roles={UserRole.CUSTOMER},
            counterparty_id=counterparty.id,
            contact_person_id=contact_id,
        ),
        admin_subject(),
    )
    invitation = await invitation_repo.read(response.id)
    existing_user_id = uuid4()
    counterparty = await counterparty_repo.read(counterparty.id)
    counterparty.contact_persons[0].user_id = existing_user_id
    await counterparty_repo.update(counterparty)
    await session.commit()

    with pytest.raises(AlreadyExistsError, match="already linked"):
        await auth_service.register(invitation.token, UserCreate(password="TestPassword123"))
    await session.rollback()

    async with async_sessionmaker(engine, expire_on_commit=False)() as verify_session:
        stored_counterparty = await SqlCounterpartyRepository(verify_session).read(counterparty.id)
        stored_user = await SqlUserRepository(verify_session).get_by_email(Email(email))
        stored_invitation = await SqlInvitationRepository(verify_session).read(response.id)

    assert stored_user is None
    assert stored_invitation.is_used is False
    assert stored_counterparty.contact_persons[0].user_id == existing_user_id
