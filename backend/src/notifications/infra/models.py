from typing import Any

from datetime import datetime
from uuid import UUID

from ddf.infra.database.sqlalchemy import Base, EntityMixin
from sqlalchemy import TEXT, DateTime, Enum, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from ..domain.vo import ChannelType, NotificationType


class NotificationOrm(EntityMixin, Base):
    __tablename__ = "notifications"

    user_id: Mapped[UUID]
    title: Mapped[str]
    message: Mapped[str] = mapped_column(TEXT)
    notification_type: Mapped[NotificationType] = mapped_column(Enum(NotificationType))
    read: Mapped[bool]
    data: Mapped[dict[str, Any]] = mapped_column(JSONB)


class UserPreferenceOrm(EntityMixin, Base):
    __tablename__ = "user_preferences"

    user_id: Mapped[UUID]
    notification_type: Mapped[NotificationType] = mapped_column(Enum(NotificationType))
    counterparty_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("counterparties.id", ondelete="CASCADE"), nullable=True
    )
    enabled_channels: Mapped[list[ChannelType]] = mapped_column(JSONB)
    muted_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        UniqueConstraint("user_id", "notification_type", "counterparty_id", name="uq_pref_scope",
                         postgresql_nulls_not_distinct=True),
    )
