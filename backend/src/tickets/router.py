from typing import Annotated

from uuid import UUID

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status

from src.activity_logs.dependencies import ActivityLogPaginatorFunc, get_activity_logs_paginator
from src.activity_logs.schemas import ActivityLogResponse
from src.iam.dependencies import (
    CurrentSubjectDep,
    CurrentUserDep,
    UserRepoDep,
    get_current_subject,
)
from src.shared.dependencies import PaginationDep
from src.shared.schemas import Page

from .dependencies import (
    CommentServiceDep,
    DslTicketSearchExpressionDep,
    LegacyTicketSearchExpressionDep,
    ReactionServiceDep,
    TicketQueryServiceDep,
    TicketRepoDep,
    TicketServiceDep,
    get_ticket_or_404,
)
from .domain.activity_logs import AGGREGATE_TYPE
from .domain.vo import ReactionType
from .infra.ai import suggest_ticket_fields
from .routers.messenger import router as messenger_router
from .schemas import (
    CommentCreate,
    CommentEdit,
    CommentResponse,
    CommentWithReactionsResponse,
    PredictionResponse,
    ReactionResponse,
    TicketAssign,
    TicketCreate,
    TicketEdit,
    TicketParticipant,
    TicketPredict,
    TicketResponse,
    TicketViewResponse,
)

router = APIRouter(prefix="/tickets", tags=["Заявки"])
router.include_router(messenger_router)
v2_router = APIRouter(prefix="/tickets", tags=["Заявки v2"])


@router.post(
    path="",
    status_code=status.HTTP_201_CREATED,
    response_model=TicketResponse,
    summary="Создать новую заявку",
)
async def create_ticket(
    current_subject: CurrentSubjectDep, data: TicketCreate, service: TicketServiceDep
) -> TicketResponse:
    return await service.create(data, current_subject)


@router.post(
    path="/search",
    status_code=status.HTTP_200_OK,
    response_model=Page[TicketViewResponse],
    dependencies=[Depends(get_current_subject)],
    summary="Получить список тикетов",
)
async def search_tickets(
    query: LegacyTicketSearchExpressionDep,
    current_subject: CurrentSubjectDep,
    pagination: PaginationDep,
    service: TicketQueryServiceDep,
) -> Page[TicketViewResponse]:
    return await service.get_tickets(pagination, query=query, current_subject=current_subject)


@v2_router.post(
    path="/search",
    status_code=status.HTTP_200_OK,
    response_model=Page[TicketViewResponse],
    dependencies=[Depends(get_current_subject)],
    summary="Получить список тикетов через DDF DSL",
)
async def search_tickets_v2(
    query: DslTicketSearchExpressionDep,
    current_subject: CurrentSubjectDep,
    pagination: PaginationDep,
    service: TicketQueryServiceDep,
) -> Page[TicketViewResponse]:
    return await service.get_tickets(pagination, query=query, current_subject=current_subject)


@router.get(
    path="/{ticket_id}",
    status_code=status.HTTP_200_OK,
    response_model=TicketResponse,
    dependencies=[Depends(get_current_subject)],
    summary="Получить заявку",
)
async def get_ticket(ticket: TicketResponse = Depends(get_ticket_or_404)) -> TicketResponse:
    return ticket


@router.get(
    path="/{ticket_id}/participants",
    status_code=status.HTTP_200_OK,
    response_model=list[TicketParticipant],
    dependencies=[Depends(get_current_subject)],
    summary="Получить участников заявки",
)
async def get_ticket_participants(
    ticket_id: UUID,
    service: TicketQueryServiceDep,
) -> list[TicketParticipant]:
    return await service.get_ticket_participants(ticket_id)


@router.patch(
    path="/{ticket_id}",
    status_code=status.HTTP_200_OK,
    response_model=TicketResponse,
    summary="Редактирование тикета",
    description="",
)
async def update_ticket(
    ticket_id: UUID,
    data: TicketEdit,
    current_subject: CurrentSubjectDep,
    service: TicketServiceDep,
) -> TicketResponse:
    return await service.edit(ticket_id, data, current_subject=current_subject)


@router.post(
    path="/{ticket_id}/assign",
    status_code=status.HTTP_200_OK,
    response_model=TicketResponse,
    summary="Назначить тикет на пользователя",
    description="Назначает тикет на агента поддержки. Доступно только для сотрудников поддержки",
)
async def assign_ticket(
    ticket_id: UUID,
    data: TicketAssign,
    current_subject: CurrentSubjectDep,
    service: TicketServiceDep,
) -> TicketResponse:
    return await service.assign(
        ticket_id=ticket_id,
        assignee_id=data.assignee_id,
        current_subject=current_subject,
    )


@router.delete(
    path="/{ticket_id}",
    status_code=status.HTTP_200_OK,
    response_model=TicketResponse,
    summary="Архивирование тикета",
    description="Soft-delete метод, не удаляет тикет фактически (добавляет в архив)",
)
async def delete_ticket(
    ticket_id: UUID, current_subject: CurrentSubjectDep, service: TicketServiceDep
) -> TicketResponse:
    return await service.archive(ticket_id=ticket_id, current_subject=current_subject)


@router.delete(
    path="/{ticket_id}/permanent",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Безвозвратно удалить заявку",
    description="Доступно только агентам поддержки и системным администраторам.",
    responses={
        401: {"description": "Требуется авторизация"},
        403: {"description": "Недостаточно прав"},
        404: {"description": "Заявка не найдена"},
        409: {"description": "Ключ файла не соответствует владельцу вложения"},
    },
)
async def hard_delete_ticket(
    ticket_id: UUID,
    current_subject: CurrentSubjectDep,
    service: TicketServiceDep,
) -> None:
    await service.hard_delete(
        ticket_id=ticket_id,
        current_subject=current_subject,
    )


async def _ticket_author_names(
    ticket_id: UUID,
    viewer_id: UUID,
    ids: set[UUID],
    users: UserRepoDep,
    tickets: TicketRepoDep,
) -> dict[UUID, str]:
    """Resolve only authors on this page, within the viewer's ticket scope."""
    if not ids:
        return {}
    viewer = await users.read(viewer_id)
    if not viewer or not viewer.is_active:
        return {}
    if not (viewer.is_staff and viewer.counterparty_id is None):
        ticket = await tickets.read(ticket_id)
        if not (viewer.is_customer and viewer.counterparty_id and ticket
                and ticket.counterparty_id == viewer.counterparty_id):
            return {}
    authors = await users.get_by_ids(list(ids))
    names = {}
    for user in authors:
        name = user.full_name.value.strip() if user.full_name else ""
        if not name or name == "None":
            name = user.username.value.strip() if user.username else ""
        if name:
            names[user.id] = name
    return names


@router.get(
    path="/{ticket_id}/history",
    status_code=status.HTTP_200_OK,
    response_model=Page[ActivityLogResponse],
    dependencies=[Depends(get_current_subject)],
    summary="Получить историю бизнес действий",
    description="Журнал всех зарегистрированные события над заявкой",
)
async def get_ticket_history(
    ticket_id: UUID,
    viewer: CurrentUserDep,
    users: UserRepoDep,
    tickets: TicketRepoDep,
    paginator: ActivityLogPaginatorFunc = Depends(get_activity_logs_paginator),
) -> Page[ActivityLogResponse]:
    page = await paginator(AGGREGATE_TYPE, ticket_id)
    names = await _ticket_author_names(
        ticket_id, viewer.id, {item.actor_id for item in page.items}, users, tickets,
    )
    for item in page.items:
        item.actor_full_name = names.get(item.actor_id)
    return page


@router.get(
    path="/{ticket_id}/comments",
    status_code=status.HTTP_200_OK,
    response_model=Page[CommentWithReactionsResponse],
    summary="Получение комментариев тикета",
)
async def get_ticket_comments(
    ticket_id: UUID,
    pagination: PaginationDep,
    current_user: CurrentUserDep,
    service: CommentServiceDep,
    users: UserRepoDep,
    tickets: TicketRepoDep,
    include_internal: Annotated[
        bool, Query(..., description="Видеть внутренние комментарии (только для поддержки)")
    ] = False,
) -> Page[CommentWithReactionsResponse]:
    page = await service.get_comments(
        ticket_id=ticket_id,
        pagination=pagination,
        current_subject=current_user,
        include_internal=include_internal,
    )
    if page.items:
        names = await _ticket_author_names(
            page.items[0].ticket_id, current_user.id,
            {item.author_id for item in page.items}, users, tickets,
        )
        for item in page.items:
            item.author_full_name = names.get(item.author_id)
    return page


@router.get(
    path="/comments/{comment_id}/replies",
    status_code=status.HTTP_200_OK,
    response_model=Page[CommentWithReactionsResponse],
    summary="Получение ответов на комментарий",
)
async def get_comment_replies(
    comment_id: UUID,
    pagination: PaginationDep,
    current_user: CurrentUserDep,
    service: CommentServiceDep,
    users: UserRepoDep,
    tickets: TicketRepoDep,
    include_internal: Annotated[
        bool, Query(..., description="Видеть внутренние комментарии (только для поддержки)")
    ] = False,
) -> Page[CommentWithReactionsResponse]:
    page = await service.get_comment_replies(
        comment_id=comment_id,
        pagination=pagination,
        current_subject=current_user,
        include_internal=include_internal,
    )
    if page.items:
        names = await _ticket_author_names(
            page.items[0].ticket_id, current_user.id,
            {item.author_id for item in page.items}, users, tickets,
        )
        for item in page.items:
            item.author_full_name = names.get(item.author_id)
    return page


@router.post(
    path="/{ticket_id}/comments",
    status_code=status.HTTP_201_CREATED,
    response_model=CommentResponse,
    summary="Оставить комментарий к тикету",
)
async def add_comment(
    ticket_id: UUID,
    data: CommentCreate,
    current_user: CurrentUserDep,
    service: CommentServiceDep,
) -> CommentResponse:
    return await service.add_comment(ticket_id, data, current_user)


@router.post(
    path="/{ticket_id}/comments/{comment_id}/replies",
    status_code=status.HTTP_201_CREATED,
    response_model=CommentResponse,
    summary="Ответить на комментарий",
)
async def add_comment_reply(
    ticket_id: UUID,
    comment_id: UUID,
    data: CommentCreate,
    current_user: CurrentUserDep,
    service: CommentServiceDep,
) -> CommentResponse:
    return await service.reply_to_comment(
        ticket_id=ticket_id,
        parent_comment_id=comment_id,
        data=data,
        current_subject=current_user,
    )


@router.patch(
    path="/{ticket_id}/comments/{comment_id}",
    status_code=status.HTTP_200_OK,
    response_model=CommentResponse,
    summary="Редактирование комментария",
)
async def edit_comment(
    ticket_id: UUID,
    comment_id: UUID,
    data: CommentEdit,
    current_user: CurrentUserDep,
    service: CommentServiceDep,
) -> CommentResponse:
    return await service.edit_comment(
        ticket_id=ticket_id, comment_id=comment_id, data=data, edited_by=current_user.user_id
    )


@router.delete(
    path="/{ticket_id}/comments/{comment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удаление комментария (Soft-delete)",
)
async def delete_comment(
    ticket_id: UUID,
    comment_id: UUID,
    current_user: CurrentUserDep,
    service: CommentServiceDep,
) -> None:
    return await service.delete_comment(
        ticket_id=ticket_id,
        comment_id=comment_id,
        deleted_by=current_user.user_id,
        deleted_by_role=current_user.role,
    )


@router.post(
    path="/comments/{comment_id}/reactions",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Оставить/переключить реакцию",
    description="""\
    Реализует 3 сценария:

     - Создание новой реакции
     - Переключение между реакциями (реакция была создана, пользователь нажал на другую)
     - Удаление реакции (пользователь нажал на поставленную реакцию)
    """,
)
async def toggle_reaction(
    comment_id: UUID,
    current_user: CurrentUserDep,
    service: ReactionServiceDep,
    reaction_type: Annotated[
        ReactionType, Body(..., embed=True, description="Реакция, которую нужно оставить")
    ],
) -> None:
    return await service.toggle(
        comment_id=comment_id, current_subject=current_user, reaction_type=reaction_type
    )


@router.get(
    path="/comments/{comment_id}/reactions",
    status_code=status.HTTP_200_OK,
    response_model=ReactionResponse,
    summary="Получение реакции на комментарий",
)
async def get_comment_reactions(
    comment_id: UUID, current_user: CurrentUserDep, service: ReactionServiceDep
) -> ReactionResponse:
    return await service.get_reactions_for_comment(comment_id, current_user)


@router.patch(
    path="/{ticket_id}/status",
    status_code=status.HTTP_200_OK,
    response_model=TicketResponse,
    summary="Изменить статус тикета",
)
async def change_ticket_status(
    ticket_id: UUID,
    new_status: Annotated[str, Body(..., embed=True)],
    current_subject: CurrentSubjectDep,
    service: TicketServiceDep,
) -> TicketResponse:
    status_map = {
        "pending_approval": service.submit_for_approval,
        "open": service.approve,
        "in_progress": service.start_progress,
        "resolved": service.resolve,
        "closed": service.close,
        "canceled": service.cancel,
        "rejected": service.reject,
        "reopened": service.reopen,
        "waiting": service.wait,
    }

    handler = status_map.get(new_status)
    if handler is None:
        raise HTTPException(status_code=400, detail=f"Unsupported status: {new_status}")

    return await handler(ticket_id, current_subject)


@router.post(
    path="/predict",
    status_code=status.HTTP_200_OK,
    response_model=PredictionResponse,
    summary="Определение приоритета и генерация тегов",
)
async def suggest_for_ticket(data: TicketPredict) -> PredictionResponse:
    return await suggest_ticket_fields(data)
