from uuid import UUID

from sqlalchemy import func, select, update

from ...shared.infra.repos import ModelMapper, SqlAlchemyRepository
from ...shared.schemas import Page, Pagination
from ..domain.entities import Notification, UserPreference
from ..domain.vo import NotificationType
from .models import NotificationOrm, UserPreferenceOrm


class NotificationMapper(ModelMapper[Notification, NotificationOrm]):
    @staticmethod
    def to_entity(model: NotificationOrm) -> Notification:
        return Notification(
            id=model.id,
            created_at=model.created_at,
            updated_at=model.updated_at,
            deleted_at=model.deleted_at,
            user_id=model.user_id,
            title=model.title,
            message=model.message,
            type=model.notification_type,
            read=model.read,
            data=model.data,
        )

    @staticmethod
    def from_entity(entity: Notification) -> NotificationOrm:
        return NotificationOrm(
            id=entity.id,
            created_at=entity.created_at,
            updated_at=entity.updated_at,
            deleted_at=entity.deleted_at,
            user_id=entity.user_id,
            title=entity.title,
            message=entity.message,
            notification_type=entity.type,
            read=entity.read,
            data=entity.data,
        )


class SqlNotificationRepository(SqlAlchemyRepository[Notification, NotificationOrm]):
    model = NotificationOrm
    model_mapper = NotificationMapper

    def _scope(self, user_id: UUID, counterparty_id: UUID | None, types: list[NotificationType] | None = None):
        from sqlalchemy import String, cast, exists, or_
        from src.iam.infra.models import UserOrm
        from src.tickets.infra.models import TicketOrm

        condition = self.model.user_id == user_id
        ticket_id = self.model.data["ticket_id"].astext
        admin = UserOrm.roles.contains(["customer_admin"])
        allowed = exists().where(
            cast(TicketOrm.id, String) == ticket_id,
            TicketOrm.deleted_at.is_(None),
            TicketOrm.counterparty_id == UserOrm.counterparty_id,
            or_(admin, TicketOrm.reporter_id == user_id),
        ).correlate(UserOrm, self.model)
        condition &= or_(ticket_id.is_(None), ~exists().where(
            UserOrm.id == user_id,
            or_(admin, UserOrm.roles.contains(["customer"])),
            ~allowed,
        ))
        if counterparty_id is not None:
            condition &= self.model.data["counterparty_id"].astext == str(counterparty_id)
        if types:
            condition &= self.model.notification_type.in_(types)
        return condition

    async def mark_all_as_read(self, user_id: UUID, counterparty_id: UUID | None = None, types: list[NotificationType] | None = None) -> None:
        await self.session.execute(
            update(self.model)
            .where(self._scope(user_id, counterparty_id, types), self.model.read.is_(False))
            .values(read=True, updated_at=func.now())
        )

    async def get_unread_count(self, user_id: UUID, counterparty_id: UUID | None = None, types: list[NotificationType] | None = None) -> int:
        # Формирование запроса
        stmt = select(self.model).where(
            self._scope(user_id, counterparty_id, types) & self.model.read.is_(False)
        )
        count_stmt = select(func.count()).select_from(stmt.subquery())

        return await self.session.scalar(count_stmt)

    async def get_by_user(
            self, user_id: UUID, pagination: Pagination, unread_only: bool = False,
            counterparty_id: UUID | None = None, types: list[NotificationType] | None = None,
    ) -> Page[Notification]:
        stmt = select(self.model).where(self._scope(user_id, counterparty_id, types))

        if unread_only:
            stmt = stmt.where(self.model.read.is_(False))

        return await self._paginate(stmt.order_by(self.model.created_at.desc(), self.model.id.desc()), pagination)


class UserPreferenceMapper(ModelMapper[UserPreference, UserPreferenceOrm]):
    @staticmethod
    def to_entity(model: UserPreferenceOrm) -> UserPreference:
        return UserPreference(
            id=model.id,
            created_at=model.created_at,
            updated_at=model.updated_at,
            deleted_at=model.deleted_at,
            user_id=model.user_id,
            notification_type=model.notification_type,
            counterparty_id=model.counterparty_id,
            enabled_channels=set(model.enabled_channels),
            muted_until=model.muted_until,
        )

    @staticmethod
    def from_entity(entity: UserPreference) -> UserPreferenceOrm:
        return UserPreferenceOrm(
            id=entity.id,
            created_at=entity.created_at,
            updated_at=entity.updated_at,
            deleted_at=entity.deleted_at,
            user_id=entity.user_id,
            notification_type=entity.notification_type,
            counterparty_id=entity.counterparty_id,
            enabled_channels=list(entity.enabled_channels),
            muted_until=entity.muted_until,
        )


class SqlUserPreferenceRepository(SqlAlchemyRepository[UserPreference, UserPreferenceOrm]):
    model = UserPreferenceOrm
    model_mapper = UserPreferenceMapper

    async def get_for_notification(
            self, user_id: UUID, notification_type: NotificationType, counterparty_id: UUID | None = None
    ) -> UserPreference | None:
        stmt = select(self.model).where(
            (self.model.user_id == user_id) & (self.model.notification_type == notification_type)
            & ((self.model.counterparty_id == counterparty_id) | self.model.counterparty_id.is_(None))
        ).order_by(self.model.counterparty_id.is_(None)).limit(1)
        result = await self.session.execute(stmt)
        model = result.scalar_one_or_none()
        return None if model is None else self.model_mapper.to_entity(model)

    async def get_by_user(self, user_id: UUID) -> list[UserPreference]:
        stmt = select(self.model).where(self.model.user_id == user_id)
        results = await self.session.execute(stmt)
        models = results.scalars().all()
        return [self.model_mapper.to_entity(model) for model in models]
