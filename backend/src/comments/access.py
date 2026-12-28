"""Shared ticket and conversation visibility checks for both comment services."""
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole
from src.shared.domain.exceptions import NotFoundError
from src.tickets.domain.authz import customer_can_view
from src.tickets.domain.repos import TicketRepository

from .domain.vo import AggregateType, CommentVisibility


def is_customer(subject):
    return bool(set(subject.roles) & UserRole.customer_roles())


def require_visibility(subject, visibility, author_id=None):
    if is_customer(subject):
        allowed = visibility == CommentVisibility.PUBLIC
    else:
        allowed = bool(set(subject.roles) & UserRole.staff_roles())
        if visibility == CommentVisibility.NOTE:
            allowed = allowed and author_id == subject.id
        elif visibility == CommentVisibility.INTERNAL:
            allowed = allowed and bool(set(subject.roles) & (UserRole.support_roles() | {UserRole.ADMIN}))
    if not allowed:
        raise PermissionDeniedError("Comment visibility denied")


def require_ticket(subject, ticket, internal=False):
    if ticket.deleted_at is not None:
        raise NotFoundError("Ticket not found")
    if is_customer(subject) and not customer_can_view(subject, ticket):
        raise PermissionDeniedError("Ticket outside customer scope")
    require_visibility(subject, CommentVisibility.INTERNAL if internal else CommentVisibility.PUBLIC)


class CommentAccess:
    def __init__(self, tickets: TicketRepository):
        self.tickets = tickets

    async def aggregate(self, subject, ref):
        require_visibility(subject, CommentVisibility.PUBLIC)
        if ref.type == AggregateType.TICKET:
            ticket = await self.tickets.read(ref.id)
            if ticket is None:
                raise NotFoundError("Ticket not found")
            require_ticket(subject, ticket)
        elif ref.type != AggregateType.TASK or is_customer(subject):
            raise PermissionDeniedError("Comment access denied")

    async def comment(self, subject, comment):
        if comment.deleted_at is not None:
            raise NotFoundError("Comment not found")
        await self.aggregate(subject, comment.aggregate)
        require_visibility(subject, comment.visibility, comment.author_id)
