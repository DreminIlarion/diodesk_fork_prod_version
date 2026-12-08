# /app/src/tasks/dependencies.py
from datetime import datetime, timezone
from typing import Annotated, Any
from uuid import UUID

from ddf.application.dsl import Condition, Expression, Group
from ddf.application.dtos import QueryDTO
from fastapi import Body, Depends, Query

from src.activity_logs.dependencies import ActivityLogRecorderDep
from src.iam.dependencies import UserRepoDep
from src.projects.dependencies import ProjectRepoDep
from src.shared.dependencies import EventPublisherDep, SessionDep
from src.shared.domain.repos import get_or_raise_404
from src.shared.domain.vo import Priority
from src.tickets.dependencies import TicketRepoDep

from .domain.authz import TaskAuthZService
from .domain.entities import Task
from .domain.repos import TaskRepository
from .dsl import legacy_kanban_filters_to_expression
from .infra.repos import SqlTaskRepository, TASK_FILTER_WHITELIST
from .mappers import map_task_to_response
from .schemas import TaskResponse
from .services import TaskBoardService, TaskService

_DATE_FIELDS = frozenset(
    f for f in TASK_FILTER_WHITELIST if f.endswith("At")
) | {"dueDate"}


def _parse_dt(value: Any) -> Any:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str):
        try:
            dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            return value
    return value


def _normalize_dates(node: Any) -> Any:
    if node is None:
        return None
    if isinstance(node, Condition):
        if node.field in _DATE_FIELDS:
            return node.model_copy(update={"value": _parse_dt(node.value)})
        return node
    if isinstance(node, Group):
        return node.model_copy(
            update={"filters": tuple(_normalize_dates(f) for f in node.filters)}
        )
    return node


def get_task_repo(session: SessionDep) -> SqlTaskRepository:
    return SqlTaskRepository(session)


TaskRepoDep = Annotated[TaskRepository, Depends(get_task_repo)]


async def get_task_or_404(
        task_id: UUID,
        task_repo: TaskRepoDep,
) -> TaskResponse:
    task = await get_or_raise_404(task_repo.read, task_id, Task)
    return map_task_to_response(task)


def get_task_service(
        session: SessionDep,
        task_repo: TaskRepoDep,
        ticket_repo: TicketRepoDep,
        user_repo: UserRepoDep,
        project_repo: ProjectRepoDep,
        activity_log_recorder: ActivityLogRecorderDep,
        event_publisher: EventPublisherDep,
) -> TaskService:
    return TaskService(
        uow=session,
        task_repo=task_repo,
        ticket_repo=ticket_repo,
        user_repo=user_repo,
        project_repo=project_repo,
        task_authz_service=TaskAuthZService(),
        activity_log_recorder=activity_log_recorder,
        event_publisher=event_publisher,
    )


def get_task_board_service(
        task_repo: TaskRepoDep,
        ticket_repo: TicketRepoDep,
        user_repo: UserRepoDep,
        project_repo: ProjectRepoDep,
) -> TaskBoardService:
    return TaskBoardService(
        task_repo=task_repo,
        ticket_repo=ticket_repo,
        user_repo=user_repo,
        project_repo=project_repo,
    )


TaskServiceDep = Annotated[TaskService, Depends(get_task_service)]
TaskBoardServiceDep = Annotated[TaskBoardService, Depends(get_task_board_service)]


def get_kanban_query(
    priorities: Annotated[
        list[Priority] | None,
        Query(..., description="По приоритету"),
    ] = None,
    overdue_only: Annotated[
        bool,
        Query(..., description="Только просроченные"),
    ] = False,
    stage_ids: Annotated[
        list[UUID] | None,
        Query(..., description="По этапам проекта"),
    ] = None,
) -> Expression | None:
    return legacy_kanban_filters_to_expression(
        priorities=priorities,
        overdue_only=overdue_only,
        stage_ids=stage_ids,
    )


KanbanQueryDep = Annotated[
    Expression | None,
    Depends(get_kanban_query),
]


def get_dsl_task_search_expression(
    request: Annotated[QueryDTO | None, Body()] = None,
) -> Expression | None:
    return _normalize_dates(request)


DslTaskSearchExpressionDep = Annotated[
    Expression | None,
    Depends(get_dsl_task_search_expression),
]
