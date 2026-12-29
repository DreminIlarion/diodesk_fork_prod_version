from uuid import UUID

from fastapi import APIRouter, Depends, status

from src.employee_work.api import employee_work
from src.iam.dependencies import CurrentSubjectDep, get_current_subject
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole
from src.shared.dependencies import PaginationDep
from src.shared.schemas import Page

from .dependencies import (
    DslTaskSearchExpressionDep,
    KanbanQueryDep,
    TaskBoardServiceDep,
    TaskServiceDep,
    get_task_or_404,
)
from .schemas import (
    AssigneeId,
    KanbanBoard,
    KanbanContextType,
    KanbanSearchRequest,
    NewStatus,
    ReviewDecision,
    ReviewerId,
    TaskBriefResponse,
    TaskCreate,
    TaskParentUpdate,
    TaskResponse,
    TaskUpdate,
    TaskViewResponse,
)


def require_task_staff(subject: CurrentSubjectDep) -> None:
    if not subject.roles or any(role not in UserRole.staff_roles() for role in subject.roles):
        raise PermissionDeniedError("Tasks are restricted to staff")


router = APIRouter(
    prefix="/tasks", dependencies=[Depends(require_task_staff)], tags=["Задания сотрудникам"]
)
v2_router = APIRouter(
    prefix="/tasks", dependencies=[Depends(require_task_staff)], tags=["Задания сотрудникам v2"]
)


router.add_api_route(
    "/employee-work", employee_work, methods=["GET"], summary="Время по исполнителям заявок и задач"
)


@router.post(
    path="",
    status_code=status.HTTP_201_CREATED,
    response_model=TaskResponse,
    summary="Создать задачу"
)
async def create_task(
        data: TaskCreate, current_subject: CurrentSubjectDep, service: TaskServiceDep
) -> TaskResponse:
    return await service.create(data, current_subject)


@router.get(
    path="/{task_id}",
    status_code=status.HTTP_200_OK,
    response_model=TaskResponse,
    dependencies=[Depends(get_current_subject)],
    summary="Получить задачу",
)
async def get_task(
        task: TaskResponse = Depends(get_task_or_404),
) -> TaskResponse:
    return task


@router.patch(
    path="/{task_id}",
    status_code=status.HTTP_200_OK,
    response_model=TaskResponse,
    summary="Редактировать задачу"
)
async def update_task(
        task_id: UUID,
        data: TaskUpdate,
        current_subject: CurrentSubjectDep,
        service: TaskServiceDep,
) -> TaskResponse:
    return await service.edit(task_id, data, current_subject)


@router.patch(
    path="/{task_id}/parent",
    status_code=status.HTTP_200_OK,
    response_model=TaskResponse,
    summary="Изменить родительскую задачу",
)
async def update_task_parent(
    task_id: UUID,
    data: TaskParentUpdate,
    current_subject: CurrentSubjectDep,
    service: TaskServiceDep,
) -> TaskResponse:
    return await service.set_parent(task_id, data.parent_task_id, current_subject)


@router.get(
    path="/{task_id}/subtasks",
    response_model=Page[TaskBriefResponse],
    dependencies=[Depends(get_current_subject)],
    summary="Получить непосредственные подзадачи",
)
async def get_subtasks(
    task_id: UUID,
    pagination: PaginationDep,
    service: TaskServiceDep,
) -> Page[TaskBriefResponse]:
    return await service.list_linked(task_id, "subtasks", pagination)


@router.get(
    path="/{task_id}/related",
    response_model=Page[TaskBriefResponse],
    dependencies=[Depends(get_current_subject)],
    summary="Получить связанные задачи",
)
async def get_related_tasks(
    task_id: UUID,
    pagination: PaginationDep,
    service: TaskServiceDep,
) -> Page[TaskBriefResponse]:
    return await service.list_linked(task_id, "related", pagination)


@router.put(
    path="/{task_id}/related/{related_task_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Связать задачи",
)
async def link_related_task(
    task_id: UUID,
    related_task_id: UUID,
    current_subject: CurrentSubjectDep,
    service: TaskServiceDep,
) -> None:
    await service.set_related(
        task_id, related_task_id, linked=True, current_subject=current_subject,
    )


@router.delete(
    path="/{task_id}/related/{related_task_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить связь между задачами",
)
async def unlink_related_task(
    task_id: UUID,
    related_task_id: UUID,
    current_subject: CurrentSubjectDep,
    service: TaskServiceDep,
) -> None:
    await service.set_related(
        task_id, related_task_id, linked=False, current_subject=current_subject,
    )


@router.post(
    path="/{task_id}/status",
    status_code=status.HTTP_200_OK,
    response_model=TaskResponse,
    summary="Сменить статус"
)
async def move_task_status(
        task_id: UUID,
        new_status: NewStatus,
        current_subject: CurrentSubjectDep,
        service: TaskServiceDep,
) -> TaskResponse:
    return await service.change_status(task_id, new_status, current_subject)


@router.post(
    path="/{task_id}/assign",
    status_code=status.HTTP_200_OK,
    response_model=TaskResponse,
    summary="Назначить исполнителя"
)
async def assign_task(
        task_id: UUID,
        assignee_id: AssigneeId,
        current_subject: CurrentSubjectDep,
        service: TaskServiceDep,
) -> TaskResponse:
    return await service.assign_to(task_id, assignee_id, current_subject)


@router.post(
    path="/{task_id}/request-review",
    status_code=status.HTTP_200_OK,
    response_model=TaskResponse,
    summary="Запросить ревью"
)
async def request_task_review(
        task_id: UUID,
        reviewer_id: ReviewerId,
        current_subject: CurrentSubjectDep,
        service: TaskServiceDep,
) -> TaskResponse:
    return await service.request_review(task_id, reviewer_id, current_subject)


@router.post(
    path="/{task_id}/review",
    status_code=status.HTTP_200_OK,
    response_model=TaskResponse,
    summary="Провести ревью",
)
async def review_task(
        task_id: UUID,
        decision: ReviewDecision,
        current_subject: CurrentSubjectDep,
        service: TaskServiceDep,
) -> TaskResponse:
    return await service.review(task_id, decision, current_subject)


@router.delete(
    path="/{task_id}",
    status_code=status.HTTP_200_OK,
    response_model=TaskResponse,
    summary="Архивировать задачу"
)
async def archive_task(
        task_id: UUID, current_subject: CurrentSubjectDep, service: TaskServiceDep
) -> TaskResponse:
    return await service.archive(task_id, current_subject)


@router.post(
    path="/kanban",
    status_code=status.HTTP_200_OK,
    response_model=KanbanBoard,
    summary="Получить канбан доску"
)
async def get_kanban_board(
    context: KanbanContextType,
    pagination: PaginationDep,
    query: KanbanQueryDep,
    current_subject: CurrentSubjectDep,
    service: TaskBoardServiceDep,
) -> KanbanBoard:
    return await service.get_kanban_board(
        pagination=pagination,
        context=context,
        query=query,
        current_subject=current_subject,
    )


@v2_router.post(
    path="/kanban",
    status_code=status.HTTP_200_OK,
    response_model=KanbanBoard,
    summary="Получить канбан доску через DDF DSL",
)
async def get_kanban_board_v2(
    request: KanbanSearchRequest,
    pagination: PaginationDep,
    current_subject: CurrentSubjectDep,
    service: TaskBoardServiceDep,
) -> KanbanBoard:
    return await service.get_kanban_board(
        pagination=pagination,
        context=request.context,
        query=request.query,
        current_subject=current_subject,
    )


@v2_router.post(
    path="/search",
    status_code=status.HTTP_200_OK,
    response_model=Page[TaskViewResponse],
    dependencies=[Depends(get_current_subject)],
    summary="Поиск задач через DDF DSL",
)
async def search_tasks(
    query: DslTaskSearchExpressionDep,
    pagination: PaginationDep,
    service: TaskServiceDep,
) -> Page[TaskViewResponse]:
    return await service.search(pagination, query=query)
