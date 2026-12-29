from uuid import UUID

from ...shared.domain.repos import Repository
from ...shared.schemas import Page, Pagination
from .entities import Notification, UserPreference
from .vo import NotificationType


class NotificationRepository(Repository[Notification]):

    async def mark_all_as_read(self, user_id: UUID, counterparty_id: UUID | None = None, types: list[NotificationType] | None = None) -> None:
        """Отметить все уведомления пользователя прочитанными."""

    async def get_unread_count(self, user_id: UUID, counterparty_id: UUID | None = None, types: list[NotificationType] | None = None) -> int:
        """Количество непрочитанных уведомлений пользователя"""

    async def get_by_user(
            self, user_id: UUID, pagination: Pagination, unread_only: bool = False,
            counterparty_id: UUID | None = None, types: list[NotificationType] | None = None,
    ) -> Page[Notification]:
        """Получение уведомлений пользователя"""


class PreferenceRepository(Repository[UserPreference]):

    async def get_for_notification(
            self, user_id: UUID, notification_type: NotificationType, counterparty_id: UUID | None = None
    ) -> UserPreference | None:
        """Получение настроек пользователя для конкретного типа уведомлений"""

    async def get_by_user(self, user_id: UUID) -> list[UserPreference]:
        """Получение всех настроек пользователя"""
