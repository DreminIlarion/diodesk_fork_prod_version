from typing import Annotated

from collections.abc import Iterable
from uuid import UUID

from ddf.application.outbox import OutboxStore
from ddf.infra.outbox.sqlalchemy import SqlAlchemyOutboxStore
from fastapi import Depends, Query
from fastapi.security import OAuth2PasswordBearer

from src.core.redis import redis_client
from src.core.settings import settings
from src.crm.dependencies import CounterpartyRepoDep
from src.event_config import OUTBOX_CHANNEL
from src.shared.dependencies import PaginationDep, SessionDep
from src.shared.domain.exceptions import NotFoundError
from src.shared.domain.repos import get_or_raise_404
from src.shared.infra.mail import SmtpMailSender
from src.shared.schemas import Page

from .domain.authz import Subject
from .domain.entities import Invitation
from .domain.exceptions import PermissionDeniedError, UnauthorizedError
from .domain.repos import InvitationRepository, TokenStore, UserFilters, UserRepository
from .domain.vo import UserRole
from .infra.repos import SqlInvitationRepository, SqlUserRepository
from .infra.token_store import RedisTokenStore
from .mappers import map_invitation_to_response, map_user_to_response
from .schemas import CurrentUser, InvitationResponse, UserResponse
from ..core.database import session_factory
from .security import check_token_version, subject_from_claims, validate_token
from .services import AuthService, InvitationService

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/v1/auth/login",
    scheme_name="JWT Bearer",
    description="Вставьте JWT-токен (access token)",
)


def get_user_repo(session: SessionDep) -> SqlUserRepository:
    return SqlUserRepository(session)


def get_token_store() -> TokenStore:
    return RedisTokenStore(redis_client)


def get_invitation_repo(session: SessionDep) -> SqlInvitationRepository:
    return SqlInvitationRepository(session)


UserRepoDep = Annotated[UserRepository, Depends(get_user_repo)]
InvitationRepoDep = Annotated[InvitationRepository, Depends(get_invitation_repo)]


def get_auth_service(
    session: SessionDep,
    user_repo: UserRepoDep,
    invitation_repo: InvitationRepoDep,
    counterparty_repo: CounterpartyRepoDep,
    token_store: Annotated[TokenStore, Depends(get_token_store)],
) -> AuthService:
    return AuthService(
        uow=session,
        user_repo=user_repo,
        invitation_repo=invitation_repo,
        counterparty_repo=counterparty_repo,
        token_store=token_store,
    )


def get_mail_sender() -> SmtpMailSender:
    return SmtpMailSender(
        smtp_host=settings.mail.smtp_host,
        smtp_port=settings.mail.smtp_port,
        use_tls=settings.mail.smtp_use_tls,
    )


def get_outbox(session: SessionDep) -> OutboxStore:
    return SqlAlchemyOutboxStore(session, notify_channel=OUTBOX_CHANNEL)


OutboxDep = Annotated[OutboxStore, Depends(get_outbox)]


def get_invitation_service(
    session: SessionDep,
    user_repo: UserRepoDep,
    invitation_repo: InvitationRepoDep,
    counterparty_repo: CounterpartyRepoDep,
    mail_sender: Annotated[SmtpMailSender, Depends(get_mail_sender)],
    outbox: OutboxDep,
) -> InvitationService:
    return InvitationService(
        uow=session,
        user_repo=user_repo,
        invitation_repo=invitation_repo,
        counterparty_repo=counterparty_repo,
        mail_sender=mail_sender,
        outbox=outbox,
    )


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]
InvitationServiceDep = Annotated[InvitationService, Depends(get_invitation_service)]


async def get_current_subject(
    token: Annotated[str, Depends(oauth2_scheme)],
    blacklist: Annotated[TokenStore, Depends(get_token_store)],
) -> Subject:
    payload = validate_token(token)
    jti = payload.get("jti")

    if payload.get("type") != "access" or not jti or await blacklist.is_revoked(jti):
        raise UnauthorizedError("Token has been revoked or missing jti")

    try:
        subject = subject_from_claims(payload)
    except (KeyError, TypeError, ValueError) as exc:
        raise UnauthorizedError("Invalid access token") from exc
    if subject.is_user:
        # Streaming responses must not keep an authentication transaction open.
        async with session_factory() as session:
            version = await get_user_repo(session).get_active_token_version(subject.id)
        check_token_version(payload, version)
    return subject


def get_current_user(current_subject: Subject = Depends(get_current_subject)) -> CurrentUser:
    if not current_subject.is_user:
        raise PermissionDeniedError("Not a user")

    return CurrentUser(
        id=current_subject.id,
        email=current_subject.email.value,
        roles=current_subject.roles,
        counterparty_id=current_subject.counterparty_id,
    )


CurrentSubjectDep = Annotated[Subject, Depends(get_current_subject)]
CurrentUserDep = Annotated[CurrentUser, Depends(get_current_user)]


async def get_user_directory_scope(
    current_user: CurrentUserDep,
    user_repo: UserRepoDep,
) -> UUID | None:
    """UUID ограничивает доступ контрагентом; None даёт сотруднику доступ ко всем."""
    # Берём актуальные права из БД: роль или контрагент могли измениться после входа.
    requester = await user_repo.read(current_user.id)
    if requester is None or not requester.is_active:
        raise PermissionDeniedError("Active user account required")

    if requester.is_staff and requester.counterparty_id is None:
        return None

    if requester.is_customer and requester.counterparty_id is not None:
        return requester.counterparty_id

    raise PermissionDeniedError("User directory access denied")


UserDirectoryScopeDep = Annotated[UUID | None, Depends(get_user_directory_scope)]


async def get_me_or_404(current_user: CurrentUserDep, user_repo: UserRepoDep) -> UserResponse:
    user = await user_repo.read(current_user.id)
    if user is None:
        raise NotFoundError(f"User with ID {current_user.id} not found")

    return map_user_to_response(user)


async def get_user_or_404(
    user_id: UUID,
    user_repo: UserRepoDep,
    scope: UserDirectoryScopeDep,
) -> UserResponse:
    user = await user_repo.read(user_id)
    # Чужой и несуществующий профили возвращают одинаковый 404.
    if user is None or (scope is not None and user.counterparty_id != scope):
        raise NotFoundError(f"User with ID {user_id} not found")

    return map_user_to_response(user)


def get_user_filters(
    roles: list[UserRole] | None = Query(None, min_length=1, description="A least one filter"),
    counterparty_id: UUID | None = Query(None, description="Идентификатор контрагента"),
) -> UserFilters:
    return UserFilters(roles=roles, counterparty_id=counterparty_id)


async def paginate_users(
    pagination: PaginationDep,
    user_repo: UserRepoDep,
    scope: UserDirectoryScopeDep,
    filters: UserFilters = Depends(get_user_filters),
) -> Page[UserResponse]:
    if scope is not None:
        if filters.counterparty_id is not None and filters.counterparty_id != scope:
            raise PermissionDeniedError("Cannot list users of another counterparty")

        # Даже если клиент не передал фильтр, запрос ограничен его контрагентом.
        filters = UserFilters(roles=filters.roles, counterparty_id=scope)

    page = await user_repo.paginate(pagination, filters=filters)
    return page.to_response(map_user_to_response)


def require_role(allowed_roles: Iterable[UserRole]):

    def checker(current_subject: CurrentSubjectDep):
        if not current_subject.has_any_role(allowed_roles):
            raise PermissionDeniedError("Insufficient permissions")
        return True

    return checker


async def get_invitation_or_404(
    invitation_id: UUID, invitation_repo: InvitationRepoDep
) -> InvitationResponse:
    invitation = await get_or_raise_404(invitation_repo.read, invitation_id, Invitation)
    return map_invitation_to_response(invitation)


async def paginate_invitations(
    pagination: PaginationDep, invitation_repo: InvitationRepoDep
) -> Page[InvitationResponse]:
    page = await invitation_repo.paginate(pagination)
    return page.to_response(map_invitation_to_response)
