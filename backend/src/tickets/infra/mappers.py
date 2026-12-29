from ddf.infra.database.sqlalchemy.data_mapper import DataMapper

from src.comments.infra.models import CommentOrm, ReactionOrm
from src.media.infra.repo import AttachmentMapper
from src.shared.domain.vo import Tag
from src.shared.infra.repos import ModelMapper

from ..domain.entities import Comment, Reaction, Ticket
from ..domain.vo import TicketNumber
from .models import TicketOrm


class CommentMapper(ModelMapper[Comment, CommentOrm]):
    @staticmethod
    def to_entity(model: CommentOrm) -> Comment:
        return Comment(
            id=model.id,
            created_at=model.created_at,
            updated_at=model.updated_at,
            deleted_at=model.deleted_at,
            ticket_id=model.ticket_id,
            author_id=model.author_id,
            text=model.text,
            type=model.visibility,
            parent_comment_id=model.parent_comment_id,
            reply_count=model.reply_count,
            attachments=[
                AttachmentMapper.to_entity(attachment) for attachment in model.attachments
            ],
        )

    @staticmethod
    def from_entity(entity: Comment) -> CommentOrm:
        return CommentOrm(
            id=entity.id,
            created_at=entity.created_at,
            updated_at=entity.updated_at,
            deleted_at=entity.deleted_at,
            ticket_id=entity.ticket_id,
            author_id=entity.author_id,
            text=entity.text,
            visibility=entity.type,
            parent_comment_id=entity.parent_comment_id,
            reply_count=entity.reply_count,
            attachments=[
                AttachmentMapper.from_entity(attachment) for attachment in entity.attachments
            ],
        )


class TicketMapper(DataMapper[Ticket, TicketOrm]):
    # @staticmethod
    # def from_model(model: TicketOrm) -> Ticket:
    #     return Ticket(
    #         id=model.id,
    #         created_at=model.created_at,
    #         updated_at=model.updated_at,
    #         deleted_at=model.deleted_at,
    #         project_id=model.project_id,
    #         stage_id=model.stage_id,
    #         counterparty_id=model.counterparty_id,
    #         product_id=model.product_id,
    #         created_by=model.created_by,
    #         approved_by=model.approved_by,
    #         resolved_by=model.resolved_by,
    #         closed_by=model.closed_by,
    #         reporter_id=model.reporter_id,
    #         number=TicketNumber(model.number),
    #         title=model.title,
    #         description=model.description,
    #         type=model.ticket_type,
    #         status=model.status,
    #         priority=model.priority,
    #         assignee_id=model.assignee_id,
    #         approved_at=model.approved_at,
    #         resolved_at=model.resolved_at,
    #         closed_at=model.closed_at,
    #         tags=[Tag(name=tag["name"], color=tag["color"]) for tag in model.tags],
    #         attachments=[
    #             AttachmentMapper.to_entity(attachment) for attachment in model.attachments
    #         ],
    #     )

    @staticmethod
    def from_model(model: TicketOrm) -> Ticket:
        return Ticket(
            id=model.id,
            created_at=model.created_at,
            updated_at=model.updated_at,
            deleted_at=model.deleted_at,
            project_id=model.project_id,
            stage_id=model.stage_id,
            work_type=model.work_type,
            counterparty_id=model.counterparty_id,
            product_id=model.product_id,
            created_by=model.created_by,
            approved_by=model.approved_by,
            resolved_by=model.resolved_by,
            closed_by=model.closed_by,
            reporter_id=model.reporter_id,
            number=TicketNumber(model.number),
            title=model.title,
            description=model.description,
            type=model.ticket_type,
            status=model.status,
            priority=model.priority,
            assignee_id=model.assignee_id,
            working_since=model.working_since,
            first_worked_at=model.first_worked_at,
            work_seconds=model.work_seconds,
            work_partial=model.work_partial,
            work_by_assignee=model.work_by_assignee,
            approved_at=model.approved_at,
            resolved_at=model.resolved_at,
            closed_at=model.closed_at,
            tags=[Tag(name=tag["name"], color=tag["color"]) for tag in model.tags],
            attachments=[],
            has_attachments=bool(model.has_attachments),
        )

    @staticmethod
    def to_model(entity: Ticket) -> TicketOrm:
        return TicketOrm(
            id=entity.id,
            created_at=entity.created_at,
            updated_at=entity.updated_at,
            deleted_at=entity.deleted_at,
            project_id=entity.project_id,
            stage_id=entity.stage_id,
            work_type=entity.work_type,
            counterparty_id=entity.counterparty_id,
            product_id=entity.product_id,
            created_by=entity.created_by,
            approved_by=entity.approved_by,
            resolved_by=entity.resolved_by,
            closed_by=entity.closed_by,
            reporter_id=entity.reporter_id,
            number=entity.number.value,
            title=entity.title,
            description=entity.description,
            ticket_type=entity.type,
            status=entity.status,
            priority=entity.priority,
            assignee_id=entity.assignee_id,
            working_since=entity.working_since,
            first_worked_at=entity.first_worked_at,
            work_seconds=entity.work_seconds,
            work_partial=entity.work_partial,
            work_by_assignee=entity.work_by_assignee,
            approved_at=entity.approved_at,
            resolved_at=entity.resolved_at,
            closed_at=entity.closed_at,
            tags=[{"name": tag.name, "color": tag.color} for tag in entity.tags],
            attachments=[
                AttachmentMapper.from_entity(attachment) for attachment in entity.attachments
            ],
        )


class ReactionMapper(DataMapper[Reaction, ReactionOrm]):
    @staticmethod
    def to_entity(model: ReactionOrm) -> Reaction:
        return Reaction(
            id=model.id,
            created_at=model.created_at,
            updated_at=model.updated_at,
            deleted_at=model.deleted_at,
            comment_id=model.comment_id,
            author_id=model.author_id,
            reaction_type=model.emoji,
        )

    @staticmethod
    def from_entity(entity: Reaction) -> ReactionOrm:
        return ReactionOrm(
            id=entity.id,
            created_at=entity.created_at,
            updated_at=entity.updated_at,
            deleted_at=entity.deleted_at,
            comment_id=entity.comment_id,
            author_id=entity.author_id,
            emoji=entity.reaction_type,
        )
