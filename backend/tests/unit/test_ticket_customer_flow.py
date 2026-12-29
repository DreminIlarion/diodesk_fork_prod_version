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


@pytest.mark.parametrize("role", [UserRole.CUSTOMER, UserRole.CUSTOMER_ADMIN])
def test_feedback_is_for_customer_not_staff_who_filed_it(role):
    customer = Subject(id=uuid4(), type=SubjectType.USER, roles=[role], counterparty_id=uuid4())
    agent = Subject(id=uuid4(), type=SubjectType.USER, roles=[UserRole.SUPPORT_AGENT])
    ticket = SimpleNamespace(reporter_id=agent.id, created_by=agent.id, assignee_id=customer.id,
                             status=TicketStatus.CLOSED, counterparty_id=customer.counterparty_id)
    auth = FeedbackAuthZService()
    assert auth.can_create_feedback(customer, ticket).allowed
    assert not auth.can_create_feedback(agent, ticket).allowed
    ticket.assignee_id = None
    ticket.reporter_id = customer.id
    assert auth.can_create_feedback(customer, ticket).allowed
    ticket.status = TicketStatus.RESOLVED
    assert not auth.can_create_feedback(customer, ticket).allowed


@pytest.mark.asyncio
@pytest.mark.parametrize("relation", ["owner", "member", "removed", "outsider"])
async def test_customer_project_submission_preserves_scope(relation, monkeypatch):
    from unittest.mock import AsyncMock
    from src.projects.domain.authz import ProjectAuthZService
    from src.shared.domain.vo import Priority
    from src.tickets.domain.vo import ProjectKey, TicketType
    from src.tickets.services.ticket import TicketService
    from src.iam.domain.exceptions import PermissionDeniedError

    actor = Subject(id=uuid4(), type=SubjectType.USER, roles=[UserRole.CUSTOMER], counterparty_id=uuid4())
    project = SimpleNamespace(id=uuid4(), owner_id=actor.id if relation == "owner" else uuid4(),
                              key=ProjectKey("QA"), counterparty_id=uuid4(), is_deleted=False)
    members = AsyncMock()
    members.find.return_value = None if relation in ("outsider", "owner") else SimpleNamespace(is_deleted=relation=="removed")
    permissions = ProjectAuthZService(members)
    assert not (await permissions.can_manage_project(actor, project.id)).allowed
    assert not (await permissions.can_archive_project(actor, project.id)).allowed
    projects = AsyncMock()
    projects.read.return_value = project
    tickets = AsyncMock()
    tickets.get_total.return_value = 0
    service = TicketService(AsyncMock(), tickets, projects, AsyncMock(), AsyncMock(),
                            TicketAuthZService(members), AsyncMock(), AsyncMock())
    monkeypatch.setattr("src.tickets.services.ticket.finalize", AsyncMock())
    data = SimpleNamespace(project_id=project.id, counterparty_id=None, reporter_id=actor.id,
                           stage_id=None, title="Printer", description="Blank page", priority=Priority.MEDIUM,
                           type=TicketType.INCIDENT, product_id=None, work_type=None, tags=[])
    if relation in ("removed", "outsider"):
        with pytest.raises(PermissionDeniedError):
            await service.create(data, actor)
        tickets.create.assert_not_awaited()
    else:
        response = await service.create(data, actor)
        assert response.counterparty_id == actor.counterparty_id
        assert response.project_id == project.id
        assert response.reporter_id == actor.id
