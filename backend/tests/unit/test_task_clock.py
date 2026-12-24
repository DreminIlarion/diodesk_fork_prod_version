from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import uuid4

import pytest

from src.tasks.domain import entities
from src.tasks.domain.entities import Task, TaskNumber, TaskStatus, Priority


@pytest.fixture
def clock(monkeypatch):
    now = datetime(2026, 12, 24, tzinfo=timezone.utc)
    def advance(minutes):
        nonlocal now
        now += timedelta(minutes=minutes)
    monkeypatch.setattr(entities, "current_datetime", lambda: now)
    return advance


def make_task():
    return Task(number=TaskNumber("TASK-001"), title="Timer", priority=Priority.MEDIUM,
                status=TaskStatus.TODO, created_by=uuid4(), assignee_id=uuid4())


def test_clock_pauses_and_reopens(clock):
    task = make_task()
    def move(status):
        task.change_status(status, task.created_by)
    clock(90)
    move(TaskStatus.IN_PROGRESS)
    first = task.started_at
    clock(15)
    move(TaskStatus.PAUSED)
    assert task.actual_hours == Decimal("0.25")
    clock(180)
    move(TaskStatus.IN_PROGRESS)
    clock(30)
    move(TaskStatus.DONE)
    assert task.actual_hours == Decimal("0.75")
    assert task.working_since is None
    task.working_since = first  # simulate a legacy completed row
    clock(1440)
    move(TaskStatus.IN_PROGRESS)
    assert task.started_at == first
    clock(15)
    move(TaskStatus.DONE)
    assert task.actual_hours == 1
    assert task.working_since is None


@pytest.mark.parametrize("target", [TaskStatus.BACKLOG, TaskStatus.TODO, TaskStatus.PAUSED,
                                  TaskStatus.TO_FIX, TaskStatus.TO_TEST, TaskStatus.CANCELLED, TaskStatus.DONE])
def test_exiting_work_stops_clock(clock, target):
    task = make_task()
    task.change_status(TaskStatus.IN_PROGRESS, task.created_by)
    clock(60)
    task.change_status(target, task.created_by)
    assert task.actual_hours == 1
    assert task.working_since is None


def test_review_stops_clock(clock):
    task = make_task()
    task.change_status(TaskStatus.IN_PROGRESS, task.created_by)
    clock(30)
    task.request_review(reviewer_id=uuid4(), requested_by=task.created_by)
    clock(75)
    assert task.actual_hours == Decimal("0.5")
    assert task.working_since is None
