from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.notifications.infra.handlers import on_task_assigned, on_task_result, on_task_review
from src.tasks.domain.events import TaskAssigned, TaskReviewRequested, TaskStatusChanged
from src.tasks.domain.vo import TaskStatus


@pytest.mark.asyncio
@pytest.mark.parametrize("status,kind", [
    (TaskStatus.DONE, "task_approved"),
    (TaskStatus.TO_FIX, "task_returned"),
    (TaskStatus.TO_TEST, "task_testing"),
])
async def test_review_result_only_for_current_assignee(status, kind):
    actor, user, company = uuid4(), uuid4(), uuid4()
    task = SimpleNamespace(id=uuid4(), assignee_id=user, title="Test", number="TASK-001",
                           ticket_id=None, project_id=uuid4(), deleted_at=None)
    service = AsyncMock()
    service.session.get.side_effect = [task, SimpleNamespace(counterparty_id=company), task]
    event = TaskStatusChanged(task_id=task.id, changed_by=actor, old_status=TaskStatus.TO_REVIEW,
                              new_status=status, assignee_id=user)
    await on_task_result(event, service)
    notification, scope = service.notify.await_args.args
    assert (notification.user_id, notification.type, scope) == (user, kind, company)
    assert notification.data["task_id"] == str(task.id)
    task.assignee_id = uuid4()
    await on_task_result(event, service)
    service.notify.assert_awaited_once()


@pytest.mark.asyncio
async def test_review_request_once_and_no_self_notifications():
    actor, user, company = uuid4(), uuid4(), uuid4()
    task = SimpleNamespace(id=uuid4(), reviewer_id=user, status=TaskStatus.TO_REVIEW, title="Test",
                           number="TASK-002", ticket_id=uuid4(), deleted_at=None)
    service = AsyncMock()
    service.session.get.side_effect = [task, SimpleNamespace(counterparty_id=company)]
    await on_task_assigned(TaskAssigned(task_id=task.id, new_assignee=actor, assigned_by=actor), service)
    await on_task_result(TaskStatusChanged(task_id=task.id, old_status=TaskStatus.IN_PROGRESS,
                         new_status=TaskStatus.TO_REVIEW, changed_by=actor), service)
    await on_task_review(TaskReviewRequested(task_id=task.id, requested_by=actor, reviewer_id=user), service)
    service.notify.assert_awaited_once()
    notification, scope = service.notify.await_args.args
    assert (notification.user_id, notification.type, scope) == (user, "task_review_requested", company)
