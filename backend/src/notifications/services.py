import logging
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from ..shared.domain.exceptions import NotFoundError
from .domain.entities import Notification
from .domain.vo import ChannelType, NotificationType
from .domain.exceptions import NotificationSendingFailedError
from .domain.repos import NotificationRepository
from .resolvers import ChannelResolver

logger = logging.getLogger(__name__)


class NotificationService:
    def __init__(
            self,
            session: AsyncSession,
            repository: NotificationRepository,
            channel_resolver: ChannelResolver
    ) -> None:
        self.session = session
        self.repository = repository
        self.channel_resolver = channel_resolver

    async def notify(self, notification: Notification, counterparty_id: UUID | None = None) -> None:
        """Отправка уведомления через все подходящие каналы"""

        if ticket_id := notification.data.get("ticket_id"):
            from src.iam.infra.models import UserOrm
            from src.iam.domain.vo import UserRole
            from src.tickets.domain.authz import customer_can_view
            from src.tickets.infra.models import TicketOrm

            recipient = await self.session.get(UserOrm, notification.user_id)
            if not recipient:
                return
            if UserRole.customer_roles().intersection(recipient.roles):
                ticket = await self.session.get(TicketOrm, UUID(str(ticket_id)))
                if not ticket or ticket.deleted_at or not customer_can_view(recipient, ticket):
                    return

        if counterparty_id:
            notification.data["counterparty_id"] = str(counterparty_id)
        channels = await self.channel_resolver.resolve(
            notification.user_id, notification.type, counterparty_id
        )
        if any(channel.channel_type == ChannelType.IN_APP for channel in channels):
            await self.repository.create(notification)
            await self.session.commit()

        for channel in channels:
            try:
                await channel.send(notification)
            except NotificationSendingFailedError:
                logger.exception("Notification sending failed")

    async def mark_as_read(self, notification_id: UUID, read_by: UUID) -> Notification:
        notification = await self.repository.read(notification_id)
        if notification is None:
            raise NotFoundError(f"Notification with ID {notification_id} not found")

        was_read = notification.read
        notification.mark_as_read(read_by)
        if not was_read:
            await self.repository.update(notification)
            await self.session.commit()
        else:
            logger.warning("Notification with ID %s already marked as read", notification_id)
        return notification

    async def mark_all_as_read(self, read_by: UUID, counterparty_id: UUID | None = None, types: list[NotificationType] | None = None) -> None:
        if types:
            await self.repository.mark_all_as_read(read_by, counterparty_id, types)
        elif counterparty_id is None:
            await self.repository.mark_all_as_read(read_by)
        else:
            await self.repository.mark_all_as_read(read_by, counterparty_id)
        await self.session.commit()
