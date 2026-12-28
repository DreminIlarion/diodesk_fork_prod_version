from typing import ClassVar, override

from collections import defaultdict
from datetime import UTC, datetime
from uuid import UUID

from ddf.application.dsl import Condition
from ddf.application.dtos import OffsetPagination, QueryDTO, Sort
from ddf.application.dtos.pagination import OffsetMeta
from ddf.infra.database.sqlalchemy import SqlAlchemyRepository as DdfSqlAlchemyRepository
from sqlalchemy import ColumnElement, and_, delete, func, or_, select
from sqlalchemy.orm import selectinload

from src.activity_logs.infra.models import ActivityLogOrm
from src.comments.domain.vo import AggregateType, CommentVisibility
from src.feedbacks.infra.models import FeedbackOrm
from src.media.infra.models import AttachmentOrm
from src.media.infra.repo import AttachmentMapper
from src.shared.domain.exceptions import InvalidStateError, NotFoundError
from src.tasks.infra.models import TaskOrm, TaskSequence
from src.comments.infra.models import CommentOrm, ReactionOrm
from src.shared.infra.repos import SqlAlchemyRepository as LocalSqlAlchemyRepository
from src.shared.schemas import Page, Pagination

from ..domain.entities import Comment, Reaction, Ticket
from ..domain.repos import ReactionStats
from ..domain.vo import ReactionType
from .mappers import CommentMapper, ReactionMapper, TicketMapper
from .models import TicketOrm

TICKET_FILTER_WHITELIST = (
    "status",
    "priority",
    "ticketType",
    "counterpartyId",
    "projectId",
    "stageId",
    "assigneeId",
    "reporterId",
    "createdBy",
    "createdAt",
    "updatedAt"
)


def _compile_ticket_search(query: str) -> ColumnElement[bool]:
    """Компилирует полнотекстовый поиск заявки."""

    return TicketOrm.search_vector.op("@@")(func.plainto_tsquery("russian", query))


class SqlTicketRepository(DdfSqlAlchemyRepository[Ticket, TicketOrm]):
    model = TicketOrm
    data_mapper = TicketMapper()
    search = staticmethod(_compile_ticket_search)
    filter_whitelist: ClassVar[tuple[str, ...]] = TICKET_FILTER_WHITELIST

    @override
    async def create(self, entity: Ticket) -> Ticket:
        model = self.data_mapper.to_model(entity)
        self._session.add(model)
        await self._session.flush()
        await self._session.refresh(model, attribute_names=["has_attachments"])
        return self.data_mapper.from_model(model)

    @override
    async def read(self, ticket_id: UUID) -> Ticket | None:
        stmt = (
            select(self.model)
            .where(self.model.id == ticket_id)
            .options(selectinload(self.model.attachments))
        )
        result = await self._session.execute(stmt)
        model = result.scalar_one_or_none()

        if model is None:
            return None
        ticket = self.data_mapper.from_model(model)
        ticket.attachments = [
            AttachmentMapper.to_entity(item) for item in model.attachments
            if item.deleted_at is None
        ]
        return ticket

    @override
    async def paginate(
        self,
        pagination: Pagination,
        query: QueryDTO | None = None,
    ) -> Page[Ticket]:
        page = await self.find(
            OffsetPagination(page=pagination.page, size=pagination.size),
            query=query,
            sort=Sort(field="created_at", direction="desc"),
        )
        if not isinstance(page.meta, OffsetMeta):
            raise TypeError("Ticket pagination must use the offset strategy.")

        return Page.create(
            items=page.items,
            total_items=page.meta.total,
            page=page.meta.page,
            size=page.meta.size,
        )

    async def delete_permanently(self, ticket_id: UUID, number: str, actor_id: UUID) -> None:
        row = (await self._session.execute(
            select(TicketOrm.number, TicketOrm.project_id, TicketOrm.counterparty_id)
            .where(TicketOrm.id == ticket_id).with_for_update()
        )).one_or_none()
        if row is None:
            raise NotFoundError("Заявка не найдена")
        if row.number != number:
            raise InvalidStateError("Номер заявки не совпадает", error_code="TICKET_NUMBER_MISMATCH")

        comments = select(CommentOrm.id).where(or_(
            CommentOrm.ticket_id == ticket_id,
            and_(CommentOrm.aggregate_type == AggregateType.TICKET, CommentOrm.aggregate_id == ticket_id),
        ))
        files = select(AttachmentOrm.id).where(or_(
            and_(AttachmentOrm.owner_type == "ticket", AttachmentOrm.owner_id == ticket_id),
            and_(AttachmentOrm.owner_type == "comment", AttachmentOrm.owner_id.in_(comments)),
        ), AttachmentOrm.deleted_at.is_(None))
        references = {
            "tasks": select(TaskOrm.id).where(TaskOrm.ticket_id == ticket_id),
            "feedback": select(FeedbackOrm.id).where(FeedbackOrm.ticket_id == ticket_id),
            "attachments": files,
        }
        flags = (await self._session.execute(select(
            *(query.exists().label(key) for key, query in references.items())
        ))).one()
        blocked = [key for key, present in zip(references, flags) if present]
        if blocked:
            raise InvalidStateError("У заявки есть связанные записи", error_code="TICKET_HAS_LINKS",
                                    details={"links": blocked})

        await self._session.execute(delete(ReactionOrm).where(ReactionOrm.comment_id.in_(comments)))
        await self._session.execute(delete(CommentOrm).where(CommentOrm.id.in_(comments)))
        await self._session.execute(delete(TaskSequence).where(TaskSequence.ticket_id == ticket_id))
        await self._session.execute(delete(TicketOrm).where(TicketOrm.id == ticket_id))
        self._session.add(ActivityLogOrm(
            aggregate_type="ticket", aggregate_id=ticket_id, actor_id=actor_id,
            action="ticket.permanently_deleted", occurred_on=datetime.now(UTC), changes={},
            meta={"number": row.number, "scope": str(row.project_id or row.counterparty_id or "internal")},
        ))

    async def get_total(
        self, project_id: UUID | None = None, counterparty_id: UUID | None = None
    ) -> int:
        conditions = []

        if project_id is not None:
            conditions.append(self.model.project_id == project_id)
            if counterparty_id is not None:
                conditions.append(self.model.counterparty_id == counterparty_id)

        elif counterparty_id is not None and project_id is None:
            conditions.extend((
                self.model.counterparty_id == counterparty_id,
                self.model.project_id.is_(None),
            ))

        else:
            conditions.extend((
                self.model.project_id.is_(None),
                self.model.counterparty_id.is_(None),
            ))

        # A removed ticket still occupies its sequence slot. Count both sets in one snapshot.
        scope = str(project_id or counterparty_id or "internal")
        await self._session.execute(select(func.pg_advisory_xact_lock(func.hashtext(scope))))
        active = select(func.count()).select_from(self.model).where(and_(*conditions))
        removed = select(func.count()).select_from(ActivityLogOrm).where(
            ActivityLogOrm.action == "ticket.permanently_deleted",
            ActivityLogOrm.meta.contains({"scope": scope}),
        )
        return await self._session.scalar(select(active.scalar_subquery() + removed.scalar_subquery())) or 0

    async def get_by_reporter(self, reporter_id: UUID, pagination: Pagination) -> Page[Ticket]:
        return await self.paginate(
            pagination,
            query=Condition(field="reporterId", op="$eq", value=reporter_id),
        )


class SqlCommentRepository(LocalSqlAlchemyRepository[Comment, CommentOrm]):
    model = CommentOrm
    model_mapper = CommentMapper

    async def get_by_ticket(
        self,
        ticket_id: UUID,
        pagination: Pagination,
        *,
        user_id: UUID | None = None,
        include_notes: bool = False,
        include_internal: bool = False,
    ) -> Page[Comment]:
        if user_id is None and include_notes:
            raise ValueError("User ID required for received NOTE comments")

        base_conditions = [
            self.model.ticket_id == ticket_id,
            self.model.parent_comment_id.is_(None),
            self.model.deleted_at.is_(None),
        ]
        type_conditions = [self.model.visibility == CommentVisibility.PUBLIC]

        if include_notes:
            type_conditions.append(
                (self.model.visibility == CommentVisibility.NOTE)
                & (self.model.author_id == user_id)
            )
        if include_internal:
            type_conditions.append(self.model.visibility == CommentVisibility.INTERNAL)

        stmt = select(self.model).where(and_(*base_conditions), or_(*type_conditions))

        return await self._paginate(stmt, pagination)

    async def get_replies(
        self,
        parent_comment_id: UUID,
        pagination: Pagination,
        *,
        user_id: UUID | None = None,
        include_notes: bool = False,
        include_internal: bool = False,
    ) -> Page[Comment]:
        type_conditions = [self.model.visibility == CommentVisibility.PUBLIC]
        if include_internal:
            type_conditions.append(self.model.visibility == CommentVisibility.INTERNAL)
        if include_notes:
            type_conditions.append(
                (self.model.visibility == CommentVisibility.NOTE)
                & (self.model.author_id == user_id)
            )

        stmt = select(self.model).where(
            self.model.parent_comment_id == parent_comment_id,
            self.model.deleted_at.is_(None),
            or_(*type_conditions),
        )

        return await self._paginate(stmt, pagination)


class SqlReactionRepository(LocalSqlAlchemyRepository[Reaction, ReactionOrm]):
    model = ReactionOrm
    model_mapper = ReactionMapper

    async def find(
        self, comment_id: UUID, author_id: UUID, reaction_type: ReactionType
    ) -> Reaction | None:
        stmt = select(self.model).where(
            (self.model.comment_id == comment_id)
            & (self.model.author_id == author_id)
            & (self.model.emoji == reaction_type)
        )
        result = await self.session.execute(stmt)
        model = result.scalar_one_or_none()
        return None if model is None else self.model_mapper.to_entity(model)

    async def get_reaction_stats(self, comment_ids: list[UUID], user_id: UUID) -> ReactionStats:
        stmt = (
            select(
                self.model.comment_id,
                self.model.emoji,
                func.count(self.model.id).label("cnt"),
                func
                .count(self.model.id)
                .filter(self.model.author_id == user_id)
                .label("user_has_type"),
            )
            .where((self.model.comment_id.in_(comment_ids)) & (self.model.deleted_at.is_(None)))
            .group_by(self.model.comment_id, self.model.emoji)
        )

        result = await self.session.execute(stmt)

        counts: dict[UUID, dict[ReactionType, int]] = defaultdict(dict)
        user_reactions: dict[UUID, set[ReactionType]] = defaultdict(set)

        for row in result:
            counts[row.comment_id][row.emoji] = row.cnt
            if row.user_has_type > 0:
                user_reactions[row.comment_id].add(row.emoji)

        return ReactionStats(counts=counts, user_reactions=user_reactions)
