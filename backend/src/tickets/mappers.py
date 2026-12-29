from src.crm.domain.entities import Counterparty
from src.crm.schemas import CounterpartyReference
from src.iam.domain.entities import User
from src.iam.schemas import UserReference
from src.media.mappers import map_attachment_to_response
from src.projects.domain.entities import Project
from src.projects.schemas import ProjectReference

from .domain.entities import Comment, Ticket
from .domain.vo import ReactionType
from .schemas import (
    CommentResponse,
    CommentWithReactionsResponse,
    Tag,
    TicketPreview,
    TicketResponse,
    TicketViewResponse,
)


def map_ticket_to_preview(ticket: Ticket) -> TicketPreview:
    return TicketPreview(
        id=ticket.id,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
        created_by=ticket.created_by,
        reporter_id=ticket.reporter_id,
        number=ticket.number.value,
        title=ticket.title,
        type=ticket.type,
        status=ticket.status,
        priority=ticket.priority,
        stage_id=ticket.stage_id,
    )


def map_ticket_to_view_response(
        ticket: Ticket,
        reporter: User,
        assignee: User | None = None,
        counterparty: Counterparty | None = None,
        project: Project | None = None,
) -> TicketViewResponse:
    assignee_ref = (
        UserReference(
            id=assignee.id,
            username=assignee.username.value if assignee.username else None,
            full_name=assignee.full_name.value if assignee.full_name else "",
            email=assignee.email.value if assignee.email else "",
            type=assignee.type,
        )
        if assignee else None
    )
    counterparty_ref = (
        CounterpartyReference(
            id=counterparty.id,
            name=counterparty.name,
            email=counterparty.email,
        )
        if counterparty else None
    )
    project_ref = (
        ProjectReference(
            id=project.id,
            key=project.key.value,
            name=project.name,
        )
        if project else None
    )

    return TicketViewResponse(
        closed_at=ticket.closed_at,
        working_since=ticket.working_since,
        first_worked_at=ticket.first_worked_at,
        work_seconds=ticket.work_seconds,
        work_partial=ticket.work_partial,
        id=ticket.id,
        approved_at=ticket.approved_at,
        resolved_at=ticket.resolved_at,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
        reporter=UserReference(
            id=reporter.id,
            username=reporter.username.value if reporter.username else None,
            full_name=reporter.full_name.value if reporter.full_name else "",
            email=reporter.email.value if reporter.email else "",
            type=reporter.type,
        ),
        assignee=assignee_ref,
        counterparty=counterparty_ref,
        project=project_ref,
        stage_id=ticket.stage_id,
        number=ticket.number.value,
        title=ticket.title,
        type=ticket.type,
        status=ticket.status,
        priority=ticket.priority,
        has_attachments=ticket.has_attachments,
    )


def map_comment_to_response(comment: Comment) -> CommentResponse:
    return CommentResponse(
        id=comment.id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        ticket_id=comment.ticket_id,
        author_id=comment.author_id,
        author_role=None,  # было comment.author_role
        text=comment.text,
        type=comment.type,
        parent_comment_id=comment.parent_comment_id,
        reply_count=comment.reply_count,
        attachments=[map_attachment_to_response(attachment) for attachment in comment.attachments],
    )


def map_comment_with_reactions_to_response(
        comment: Comment,
        reaction_counts: dict[ReactionType, int],
        user_reactions: list[ReactionType]
) -> CommentWithReactionsResponse:
    return CommentWithReactionsResponse(
        id=comment.id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        ticket_id=comment.ticket_id,
        author_id=comment.author_id,
        author_role=None,  # было comment.author_role
        text=comment.text,
        type=comment.type,
        parent_comment_id=comment.parent_comment_id,
        reply_count=comment.reply_count,
        attachments=[map_attachment_to_response(attachment) for attachment in comment.attachments],
        reaction_counts=reaction_counts,
        user_reactions=user_reactions,
    )


def map_ticket_to_response(ticket: Ticket) -> TicketResponse:
    return TicketResponse(
        working_since=ticket.working_since,
        first_worked_at=ticket.first_worked_at,
        work_seconds=ticket.work_seconds,
        work_partial=ticket.work_partial,
        id=ticket.id,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
        project_id=ticket.project_id,
        stage_id=ticket.stage_id,
        counterparty_id=ticket.counterparty_id,
        product_id=ticket.product_id,
        work_type=ticket.work_type,
        created_by=ticket.created_by,
        reporter_id=ticket.reporter_id,
        number=ticket.number.value,
        title=ticket.title,
        description=ticket.description,
        type=ticket.type,
        status=ticket.status,
        priority=ticket.priority,
        created_by_role=ticket.created_by_role,
        assignee_id=ticket.assignee_id,
        closed_at=ticket.closed_at,
        resolved_at=ticket.resolved_at,
        is_archived=ticket.is_deleted,
        tags=[Tag(name=tag.name, color=tag.color) for tag in ticket.tags],
        attachments=[map_attachment_to_response(attachment) for attachment in ticket.attachments],
    )
