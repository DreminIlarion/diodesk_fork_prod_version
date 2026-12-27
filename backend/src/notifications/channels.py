from typing import ClassVar, Protocol

import logging
from urllib.parse import quote

from src.core.settings import settings

from faststream.rabbit import RabbitBroker

from src.iam.domain.repos import UserRepository
from src.shared.domain.exceptions import EmailSendingFailedError
from src.shared.infra.mail import SmtpMailSender

from .domain.entities import Notification
from .domain.exceptions import NotificationSendingFailedError
from .domain.vo import ChannelType, NotificationType
from .mappers import map_notification_to_response

logger = logging.getLogger(__name__)


class NotificationChannel(Protocol):
    channel_type: ClassVar[ChannelType]

    async def send(self, notification: Notification) -> None:
        """Отправить уведомление через текущий канал"""


def notification_email(notification: Notification):
    data = notification.data or {}
    number = data.get("number", "")
    title = data.get("task_title") or data.get("ticket_title") or notification.message
    task = data.get("task_id")
    chat = notification.type == NotificationType.COMMENT_ADDED
    path = "tasks/" + str(task) if task else "tickets/" + quote(str(number), safe="")
    url = settings.frontend_url.rstrip("/") + "/" + path + ("?tab=chat" if chat else "")
    button = "Открыть задачу" if task else "Перейти в чат" if chat else "Открыть заявку"
    change = ""
    if notification.type == NotificationType.TICKET_STATUS_CHANGED:
        change = f"{data.get('old_status', '')} → {data.get('new_status', '')}"
    heading = notification.title
    subject = f"{heading} · #{number} · {' '.join(title.split())[:90]}"
    text = f"{heading}\n#{number} · {title}\n{change}\n\n{button}: {url}"
    return subject, text, dict(heading=heading, number=number, name=title, change=change,
                               url=url, button=button, settings_url=settings.frontend_url.rstrip("/") + "/notifications")


class EmailChannel:
    channel_type = ChannelType.EMAIL

    def __init__(self, mail_sender: SmtpMailSender, user_repo: UserRepository) -> None:
        self.mail_sender = mail_sender
        self.user_repo = user_repo

    async def send(self, notification: Notification) -> None:
        user = await self.user_repo.read(notification.user_id)
        if user is None or not user.is_active or user.deleted_at:
            return
        subject, text, context = notification_email(notification)
        try:
            await self.mail_sender.send(
                to=str(user.email),
                subject=subject,
                plain_text=text,
                template_name="email/notification.html",
                context=context,
            )
            logger.info("SMTP accepted notification %s (%s)", notification.id, notification.type.value)
        except EmailSendingFailedError as e:
            raise NotificationSendingFailedError(
                "Error occurred while sending to email channel"
            ) from e


class InAppChannel:
    channel_type = ChannelType.IN_APP

    def __init__(self, broker: RabbitBroker) -> None:
        self.broker = broker

    async def send(self, notification: Notification) -> None:
        payload = map_notification_to_response(notification)
        await self.broker.publish(payload, queue="notifications.sse")
