from datetime import datetime
from uuid import UUID

from ddf.infra.database.sqlalchemy import Base, EntityMixin
from sqlalchemy import TEXT, Computed, DateTime, Enum, ForeignKey, Index, String, literal, select
from sqlalchemy.dialects.postgresql import JSONB, TSVECTOR
from sqlalchemy.orm import Mapped, column_property, mapped_column, relationship

from src.comments.infra.models import CommentOrm
from src.media.infra.models import AttachmentOrm
from src.shared.domain.vo import Priority

from ..domain.vo import TicketStatus, TicketType


class TicketOrm(EntityMixin, Base):
    __tablename__ = "tickets"

    project_id: Mapped[UUID | None] = mapped_column(nullable=True)
    stage_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("project_stages.id", ondelete="SET NULL"),
        nullable=True,
    )
    counterparty_id: Mapped[UUID | None] = mapped_column(nullable=True)
    product_id: Mapped[UUID | None] = mapped_column(nullable=True)
    work_type: Mapped[str | None] = mapped_column(String(128), nullable=True)
    created_by: Mapped[UUID]
    approved_by: Mapped[UUID | None] = mapped_column(nullable=True)
    resolved_by: Mapped[UUID | None] = mapped_column(nullable=True)
    closed_by: Mapped[UUID | None] = mapped_column(nullable=True)

    reporter_id: Mapped[UUID]
    assignee_id: Mapped[UUID | None] = mapped_column(nullable=True)

    number: Mapped[str] = mapped_column(String(25), unique=True)
    title: Mapped[str]
    description: Mapped[str] = mapped_column(TEXT)
    ticket_type: Mapped[TicketType] = mapped_column(Enum(TicketType))
    status: Mapped[TicketStatus] = mapped_column(Enum(TicketStatus))
    priority: Mapped[Priority] = mapped_column(Enum(Priority))

    working_since: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    first_worked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    work_seconds: Mapped[float] = mapped_column(server_default="0")
    work_partial: Mapped[bool] = mapped_column(server_default="false")
    work_by_assignee: Mapped[dict[str, float]] = mapped_column(JSONB, server_default="{}")

    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    tags: Mapped[list[dict[str, str]]] = mapped_column(JSONB)

    comments: Mapped[list[CommentOrm]] = relationship(back_populates="ticket")
    attachments: Mapped[list[AttachmentOrm]] = relationship(
        primaryjoin=(
            "and_(AttachmentOrm.owner_type=='ticket', "
            "foreign(AttachmentOrm.owner_id)==TicketOrm.id)"
        ),
        viewonly=True,
    )

    search_vector: Mapped[str] = mapped_column(
        TSVECTOR,
        Computed(
            "to_tsvector('russian', coalesce(title, '') || ' ' || coalesce(description, ''))",
            persisted=True,
        ),
        nullable=True,
    )
    __table_args__ = (
        Index("ix_tickets_search_vector", "search_vector", postgresql_using="gin"),
        Index("ix_tickets_stage_id", "stage_id"),
    )


TicketOrm.has_attachments = column_property(
    select(1)
    .where(
        (AttachmentOrm.owner_type == literal("ticket")) &
        (AttachmentOrm.owner_id == TicketOrm.id) &
        (AttachmentOrm.deleted_at.is_(None))
    )
    .correlate(TicketOrm)
    .exists()
)
