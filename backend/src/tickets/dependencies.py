from typing import Annotated

from datetime import datetime
from uuid import UUID

from ddf.application.dsl import Expression
from ddf.application.dtos import QueryDTO
from fastapi import Body, Depends, Query

from src.activity_logs.dependencies import ActivityLogRecorderDep
from src.core.database import session_factory
from src.crm.dependencies import CounterpartyRepoDep
from src.crm.domain.entities import Counterparty
from src.crm.infra.repos import SqlCounterpartyRepository
from src.iam.dependencies import CurrentSubjectDep, UserRepoDep
from src.iam.domain.entities import User
from src.iam.infra.repos import SqlUserRepository
from src.projects.dependencies import ProjectMemberRepoDep, ProjectRepoDep
from src.projects.domain.entities import Project
from src.projects.infra.repos import SqlProjectRepository
from src.shared.dependencies import (
    EventPublisherDep,
    SessionDep,
)

from ..shared.domain.repos import get_or_raise_404
from .data_loaders import ReferenceLoader
from .domain.authz import TicketAuthZService
from .domain.entities import Ticket
from .domain.repos import CommentRepository, ReactionRepository, TicketRepository
from .dsl import legacy_ticket_search_to_expression
from .infra.repos import SqlCommentRepository, SqlReactionRepository, SqlTicketRepository
from .mappers import map_ticket_to_response
from .schemas import (
    LegacyTicketSearch,
    TicketDetailResponse,
)
from datetime import datetime, timezone

from ddf.application.dsl import Condition, Expression, Group

_DATE_FIELDS = {"createdAt", "updatedAt", "resolvedAt", "closedAt", "approvedAt"}



from .services import CommentService, ReactionService, TicketQueryService, TicketService


def get_ticket_repo(session: SessionDep) -> SqlTicketRepository:
    return SqlTicketRepository(session)


def get_comment_repo(session: SessionDep) -> SqlCommentRepository:
    return SqlCommentRepository(session)


def get_reaction_repo(session: SessionDep) -> SqlReactionRepository:
    return SqlReactionRepository(session)


TicketRepoDep = Annotated[TicketRepository, Depends(get_ticket_repo)]
CommentRepoDep = Annotated[CommentRepository, Depends(get_comment_repo)]
ReactionRepoDep = Annotated[ReactionRepository, Depends(get_reaction_repo)]


def get_ticket_authz_service(member_repo: ProjectMemberRepoDep) -> TicketAuthZService:
    return TicketAuthZService(member_repo)


TicketAuthZServiceDep = Annotated[TicketAuthZService, Depends(get_ticket_authz_service)]


def get_ticket_service(
    session: SessionDep,
    counterparty_repo: CounterpartyRepoDep,
    ticket_repo: TicketRepoDep,
    project_repo: ProjectRepoDep,
    user_repo: UserRepoDep,
    ticket_authz_service: TicketAuthZServiceDep,
    activity_log_recorder: ActivityLogRecorderDep,
    event_publisher: EventPublisherDep,
) -> TicketService:
    return TicketService(
        uow=session,
        counterparty_repo=counterparty_repo,
        ticket_repo=ticket_repo,
        project_repo=project_repo,
        user_repo=user_repo,
        ticket_authz_service=ticket_authz_service,
        activity_log_recorder=activity_log_recorder,
        event_publisher=event_publisher,
    )


async def load_users(user_ids: list[UUID]) -> list[User]:
    async with session_factory() as session:
        user_repo = SqlUserRepository(session)
        return await user_repo.get_by_ids(user_ids)


async def load_counterparties(counterparty_ids: list[UUID]) -> list[Counterparty]:
    async with session_factory() as session:
        counterparty_repo = SqlCounterpartyRepository(session)
        return await counterparty_repo.get_by_ids(counterparty_ids)


async def load_projects(project_ids: list[UUID]) -> list[Project]:
    async with session_factory() as session:
        project_repo = SqlProjectRepository(session)
        return await project_repo.get_by_ids(project_ids)


def get_reference_loader() -> ReferenceLoader:
    return ReferenceLoader(
        users_loader=load_users,
        counterparties_loader=load_counterparties,
        projects_loader=load_projects,
    )


def get_ticket_query_service(
    ticket_repo: TicketRepoDep,
    reference_loader: ReferenceLoader = Depends(get_reference_loader),
) -> TicketQueryService:
    return TicketQueryService(ticket_repo=ticket_repo, reference_loader=reference_loader)


def get_comment_service(
    activity_log_recorder: ActivityLogRecorderDep,
    session: SessionDep,
    ticket_repo: TicketRepoDep,
    comment_repo: CommentRepoDep,
    reaction_repo: ReactionRepoDep,
    event_publisher: EventPublisherDep,
) -> CommentService:
    return CommentService(
        activity_log_recorder=activity_log_recorder,
        session=session,
        ticket_repo=ticket_repo,
        comment_repo=comment_repo,
        reaction_repo=reaction_repo,
        event_publisher=event_publisher,
    )


def get_reaction_service(
    ticket_repo: TicketRepoDep,
    session: SessionDep,
    comment_repo: CommentRepoDep,
    reaction_repo: ReactionRepoDep,
    event_publisher: EventPublisherDep,
) -> ReactionService:
    return ReactionService(
        ticket_repo=ticket_repo,
        session=session,
        comment_repo=comment_repo,
        reaction_repo=reaction_repo,
        event_publisher=event_publisher,
    )


TicketServiceDep = Annotated[TicketService, Depends(get_ticket_service)]
TicketQueryServiceDep = Annotated[TicketQueryService, Depends(get_ticket_query_service)]
CommentServiceDep = Annotated[CommentService, Depends(get_comment_service)]
ReactionServiceDep = Annotated[ReactionService, Depends(get_reaction_service)]


async def get_ticket_or_404(
    ticket_id: UUID, ticket_repo: TicketRepoDep, current_subject: CurrentSubjectDep,
) -> TicketDetailResponse:
    ticket = await get_or_raise_404(ticket_repo.read, ticket_id, Ticket)
    staff = current_subject.has_any_role(["admin", "support_manager", "support_agent"])
    return TicketDetailResponse(
        **map_ticket_to_response(ticket).model_dump(),
        work_breakdown=ticket.work_by_assignee if staff else None,
    )


def get_legacy_ticket_search_expression(
    request: Annotated[
        LegacyTicketSearch | None,
        Body(),
    ] = None,
    created_after: Annotated[
        datetime | None,
        Query(description="Создан после"),
    ] = None,
    created_before: Annotated[
        datetime | None,
        Query(description="Создан до"),
    ] = None,
) -> Expression | None:
    return legacy_ticket_search_to_expression(
        request or LegacyTicketSearch(),
        created_after=created_after,
        created_before=created_before,
    )


LegacyTicketSearchExpressionDep = Annotated[
    Expression | None,
    Depends(get_legacy_ticket_search_expression),
]




def _parse_dt(value):
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str):
        try:
            dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            return value
    return value


def _normalize_datetime_conditions(node):
    if node is None:
        return None
    if isinstance(node, Condition):
        if node.field in _DATE_FIELDS:
            return node.model_copy(update={"value": _parse_dt(node.value)})
        return node
    if isinstance(node, Group):
        return node.model_copy(
            update={"filters": tuple(_normalize_datetime_conditions(f) for f in node.filters)}
        )
    return node


def get_dsl_ticket_search_expression(
    request: Annotated[QueryDTO | None, Body()] = None,
) -> Expression | None:
    return _normalize_datetime_conditions(request)

DslTicketSearchExpressionDep = Annotated[
    Expression | None,
    Depends(get_dsl_ticket_search_expression),
]
