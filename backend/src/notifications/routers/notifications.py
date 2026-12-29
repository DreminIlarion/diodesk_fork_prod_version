from typing import Annotated

import asyncio
import logging
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, status
from faststream.rabbit import RabbitQueue, RabbitRouter
from sse_starlette.sse import EventSourceResponse, ServerSentEvent

from ...core.database import session_factory
from ...iam.dependencies import CurrentUserDep, get_user_repo, oauth2_scheme
from ...iam.domain.exceptions import UnauthorizedError
from ...iam.security import check_token_version, validate_token
from ...shared.dependencies import PaginationDep, sse_manager
from ...shared.schemas import Page, Pagination
from ..dependencies import NotificationRepoDep, NotificationServiceDep, get_notification_repo
from ..domain.vo import NotificationType
from ..mappers import map_notification_to_response
from ..preferences import router as preferences_router
from ..schemas import NotificationResponse, UnreadCountOut

TypeFilter = Annotated[list[NotificationType] | None, Query(alias="type")]

logger = logging.getLogger(__name__)

# HTTP роутер
router = APIRouter(prefix="/notifications", tags=["Уведомления"])

router.include_router(preferences_router)

# RabbitMQ брокер для subscriber'ов
broker_router = RabbitRouter()


@router.get(
    path="",
    status_code=status.HTTP_200_OK,
    response_model=Page[NotificationResponse],
    summary="Получение моих уведомлений",
)
async def get_my_notifications(
        current_user: CurrentUserDep,
        repository: NotificationRepoDep,
        pagination: PaginationDep,
        counterparty_id: UUID | None = None,
        types: TypeFilter = None,
        unread_only: Annotated[
            bool, Query(..., description="Учитывать только непрочитанные")
        ] = False,
) -> Page[NotificationResponse]:
    page = await repository.get_by_user(current_user.id, pagination, unread_only, counterparty_id, types)
    return page.to_response(map_notification_to_response)


@router.get(
    path="/unread-count",
    status_code=status.HTTP_200_OK,
    response_model=UnreadCountOut,
    summary="Получение количества непрочитанных уведомлений",
)
async def get_unread_count(
        current_user: CurrentUserDep, repository: NotificationRepoDep, counterparty_id: UUID | None = None,
        types: TypeFilter = None,
) -> UnreadCountOut:
    return {"unread_count": await repository.get_unread_count(current_user.id, counterparty_id, types)}


@router.patch(
    path="/{notification_id}/read",
    status_code=status.HTTP_200_OK,
    response_model=NotificationResponse,
    summary="Пометить уведомление как прочитанное",
)
async def mark_as_read(
        notification_id: UUID,
        current_user: CurrentUserDep,
        service: NotificationServiceDep,
) -> NotificationResponse:
    notification = await service.mark_as_read(notification_id, read_by=current_user.id)
    return map_notification_to_response(notification)


@router.patch("/read-all", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_as_read(
        current_user: CurrentUserDep, service: NotificationServiceDep, counterparty_id: UUID | None = None,
        types: TypeFilter = None,
) -> None:
    await service.mark_all_as_read(current_user.id, counterparty_id, types)


@broker_router.subscriber(
    queue=RabbitQueue("notifications.sse", durable=True, exclusive=False),
    description="Отправка уведомления в локальную очередь"
)
async def handle_notification(notification: NotificationResponse) -> None:
    await sse_manager.send_to_user(notification.user_id, notification)


@router.get(
    path="/stream",
    response_class=EventSourceResponse,
    summary="Соединение для отправки уведомлений",
)
async def notification_stream(
    request: Request, current_user: CurrentUserDep, token: Annotated[str, Depends(oauth2_scheme)]
):
    claims = validate_token(token)
    # Инициализация подключения
    queue: asyncio.Queue[NotificationResponse] = asyncio.Queue(maxsize=10)
    await sse_manager.connect(current_user.id, queue)

    async def event_generator():

        try:
            # 1. Отправка последних непрочитанных уведомлений при подключении
            async with session_factory() as session:
                unread_notifications = await get_notification_repo(session).get_by_user(
                    user_id=current_user.id,
                    pagination=Pagination(page=1, size=50),
                    unread_only=True,
                )
            for notification in unread_notifications.items:
                payload = {
                    "type": "notification",
                    "notification": map_notification_to_response(
                        notification
                    ).model_dump(mode="json"),
                }
                yield ServerSentEvent(data=payload)

            # 2. Основной цикл прослушивания очереди
            while True:
                if await request.is_disconnected():
                    logger.debug("Client disconnected (SSE)")
                    break

                try:
                    # Ожидание сообщения из очереди
                    message = await asyncio.wait_for(queue.get(), timeout=25.0)
                except TimeoutError:
                    message = None
                async with session_factory() as session:
                    version = await get_user_repo(session).get_active_token_version(current_user.id)
                try:
                    check_token_version(claims, version)
                except UnauthorizedError:
                    break
                if message is None:
                    yield ServerSentEvent(comment="ping")
                else:
                    yield ServerSentEvent(data={
                        "type": "notification",
                        "notification": message.model_dump(mode="json"),
                    })
        finally:
            # Всегда отключаем пользователя при завершении
            await sse_manager.disconnect(current_user.id, queue)

    return EventSourceResponse(event_generator(), ping=20)
