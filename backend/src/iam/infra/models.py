from datetime import datetime
from uuid import UUID

from ddf.infra.database.sqlalchemy import Base, EntityMixin
from sqlalchemy import DateTime, ForeignKey, Index, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from ..domain.vo import UserRole


class UserOrm(EntityMixin, Base):
    __tablename__ = "users"

    email: Mapped[str] = mapped_column(unique=True)
    username: Mapped[str | None] = mapped_column(nullable=True)
    full_name: Mapped[str | None] = mapped_column(nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(nullable=True)
    roles: Mapped[list[UserRole]] = mapped_column(JSONB)
    counterparty_id: Mapped[UUID | None] = mapped_column(nullable=True)
    password_hash: Mapped[str] = mapped_column(unique=True)
    is_active: Mapped[bool]
    token_version: Mapped[int] = mapped_column(default=0, server_default="0")

    # Не позволяем merge устаревшей сущности вернуть старый пароль после сброса.
    __mapper_args__ = {"version_id_col": token_version, "version_id_generator": False}

    __table_args__ = (
        Index("ix_users_counterparty_id", "counterparty_id"),
        Index("ix_users_is_active", "is_active"),
        Index("ix_users_roles_gin", "roles", postgresql_using="gin"),
    )


class InvitationOrm(EntityMixin, Base):
    __tablename__ = "invitations"

    email: Mapped[str]
    token: Mapped[str] = mapped_column(unique=True)
    invited_by: Mapped[UUID]
    granted_roles: Mapped[list[UserRole]] = mapped_column(JSONB)
    counterparty_id: Mapped[UUID | None] = mapped_column(nullable=True)
    contact_person_id: Mapped[UUID | None] = mapped_column(nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_used: Mapped[bool]

    __table_args__ = (
        Index("ix_invitation_email", "email"),
        Index("ix_invitation_expires_at", "expires_at"),
        Index("ix_invitation_roles_gin", "granted_roles", postgresql_using="gin"),
    )


class PasswordResetOrm(Base):
    __tablename__ = "password_reset_tokens"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    email: Mapped[str]
    token_hash: Mapped[str] = mapped_column(unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    notified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    __table_args__ = (
        Index("ix_reset_user_created", "user_id", "created_at"),
        Index(
            "uq_reset_pending_user",
            "user_id",
            unique=True,
            postgresql_where=text("used_at IS NULL AND revoked_at IS NULL"),
        ),
    )
