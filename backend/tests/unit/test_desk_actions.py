from types import SimpleNamespace
from uuid import uuid4

import pytest
from pydantic import ValidationError

from src.feedbacks.domain.authz import FeedbackAuthZService
from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.vo import UserRole
from src.notifications.policies import TicketAssignedPolicy
from src.tasks.domain.authz import TaskAuthZService
from src.tasks.domain.vo import TaskStatus
from src.tickets.domain.authz import TicketAuthZService
from src.tickets.schemas import TicketAssign


def actor(role):
    return Subject(id=uuid4(), type=SubjectType.USER, roles=[role.value])


@pytest.mark.parametrize("role", [UserRole.CUSTOMER, UserRole.CUSTOMER_ADMIN])
def test_feedback_scope(role):
    customer = actor(role)
    feedback = SimpleNamespace(author_id=customer.id)
    auth = FeedbackAuthZService()
    assert auth.can_view_feedback(customer, feedback).allowed
    assert auth.can_update_feedback(customer, feedback).allowed
    assert not auth.can_archive_feedback(customer, feedback).allowed
    assert not auth.can_view_feedback(actor(role), feedback).allowed
    assert not auth.can_update_feedback(actor(role), feedback).allowed
    for staff in (UserRole.SUPPORT_AGENT, UserRole.SUPPORT_MANAGER, UserRole.ADMIN):
        user = actor(staff)
        assert auth.can_view_feedback(user, feedback).allowed
        assert auth.can_update_feedback(user, feedback).allowed == (staff == UserRole.ADMIN)
        assert auth.can_archive_feedback(user, feedback).allowed == (staff == UserRole.ADMIN)


@pytest.mark.asyncio
async def test_unassign():
    assert TicketAssign(assignee_id=None).assignee_id is None
    with pytest.raises(ValidationError):
        TicketAssign()
    with pytest.raises(ValidationError):
        TicketAssign(assignee_id="")
    auth = TicketAuthZService(None)
    support = actor(UserRole.SUPPORT_AGENT)
    ticket = SimpleNamespace(project_id=None)
    assert (await auth.can_assign_ticket(support, ticket, None)).allowed
    assert not (await auth.can_assign_ticket(actor(UserRole.CUSTOMER), ticket, None)).allowed
    event = SimpleNamespace(assigned_by=support.id, assignee_id=None, old_assignee=uuid4())
    assert set(await TicketAssignedPolicy().get_targets(event)) == {support.id, event.old_assignee}


@pytest.mark.asyncio
async def test_only_designated_reviewer_decides():
    auth = TaskAuthZService()
    sender = actor(UserRole.ADMIN)
    reviewer = actor(UserRole.DEVELOPER)
    task = SimpleNamespace(status=TaskStatus.TO_REVIEW, reviewer_id=reviewer.id,
                           assignee_id=sender.id, created_by=sender.id)
    assert (await auth.can_review_task(reviewer, task)).allowed
    assert not (await auth.can_review_task(sender, task)).allowed
    assert not (await auth.can_change_status(sender, task, TaskStatus.DONE)).allowed
    assert (await auth.can_change_status(reviewer, task, TaskStatus.TO_FIX)).allowed
