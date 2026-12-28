"""Customer scope shared by ticket, comment and attachment routes."""
from uuid import UUID

from fastapi import HTTPException, Request

from src.comments.infra.models import CommentOrm
from src.comments.domain.vo import AggregateType, CommentVisibility
from src.iam.dependencies import CurrentSubjectDep
from src.iam.domain.vo import UserRole
from src.media.infra.models import AttachmentOrm
from src.shared.dependencies import SessionDep

from .domain.authz import customer_can_view
from .infra.models import TicketOrm


async def check_owner(subject, session, owner_type: str, owner_id: UUID) -> None:
    if not subject.has_any_role(UserRole.customer_roles()):
        return
    if owner_type == "comment":
        comment = await session.get(CommentOrm, owner_id)
        if not comment or comment.deleted_at or comment.visibility != CommentVisibility.PUBLIC:
            raise HTTPException(404, "Comment not found")
        owner_id = comment.ticket_id or (
            comment.aggregate_id if comment.aggregate_type == AggregateType.TICKET else None
        )
        if owner_id is None:
            raise HTTPException(404, "Comment not found")
    elif owner_type != "ticket":
        return
    ticket = await session.get(TicketOrm, owner_id)
    if not ticket or ticket.deleted_at or not customer_can_view(subject, ticket):
        raise HTTPException(404, "Ticket not found")


async def require_ticket_scope(request: Request, subject: CurrentSubjectDep, session: SessionDep):
    if not subject.has_any_role(UserRole.customer_roles()):
        return
    for kind in ("ticket", "comment", "attachment"):
        raw = request.path_params.get(f"{kind}_id")
        if not raw:
            continue
        try:
            key = UUID(str(raw))
        except ValueError:
            raise HTTPException(404, "Resource not found") from None
        if kind == "attachment":
            item = await session.get(AttachmentOrm, key)
            if not item:
                raise HTTPException(404, "Attachment not found")
            await check_owner(subject, session, item.owner_type, item.owner_id)
        else:
            await check_owner(subject, session, kind, key)
