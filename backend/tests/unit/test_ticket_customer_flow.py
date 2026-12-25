from types import SimpleNamespace
from uuid import uuid4

import pytest

from src.feedbacks.domain.authz import FeedbackAuthZService
from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.vo import UserRole
from src.iam.schemas import CurrentUser
from src.tickets.domain.authz import TicketAuthZService
from src.tickets.domain.vo import TicketStatus


@pytest.mark.parametrize("role", [UserRole.CUSTOMER, UserRole.CUSTOMER_ADMIN])
def test_chat_and_confirmation_use_same_author(role):
    author = uuid4()
    ticket = SimpleNamespace(reporter_id=author, created_by=uuid4(), status=TicketStatus.CLOSED)
    for user_id in (author, uuid4()):
        chat_user = CurrentUser(id=user_id, email="client@example.com", roles=[role])
        subject = Subject(id=user_id, type=SubjectType.USER, roles=[role.value])
        expected = user_id == author
        assert TicketAuthZService.is_customer_author(chat_user, ticket) == expected
        assert TicketAuthZService.is_customer_author(subject, ticket) == expected
        assert FeedbackAuthZService().can_create_feedback(subject, ticket).allowed == expected


def test_support_comment_does_not_count_as_customer_reply():
    staff = CurrentUser(id=uuid4(), email="staff@example.com", roles=[UserRole.SUPPORT_AGENT])
    ticket = SimpleNamespace(reporter_id=uuid4(), created_by=staff.id)
    assert not TicketAuthZService.is_customer_author(staff, ticket)


def test_pause_resume_and_single_resolution_event():
    from src.shared.domain.vo import Priority
    from src.tickets.domain.entities import Ticket
    from src.tickets.domain.events import TicketPaused, TicketResolved
    from src.tickets.domain.vo import TicketNumber, TicketType

    agent = uuid4()
    ticket = Ticket(
        number=TicketNumber("QA-26-00000001"), title="Print", description="Blank page",
        type=TicketType.INCIDENT, priority=Priority.MEDIUM, status=TicketStatus.IN_PROGRESS,
        created_by=uuid4(), reporter_id=uuid4(), assignee_id=agent,
    )
    ticket.pause(reason="Maintenance", paused_by=agent)
    assert ticket.status == TicketStatus.PAUSED
    ticket.start_progress(agent)
    ticket.resolve(agent)
    events = list(ticket.collect_events())
    assert [e.reason for e in events if isinstance(e, TicketPaused)] == ["Maintenance"]
    assert sum(isinstance(e, TicketResolved) for e in events) == 1
