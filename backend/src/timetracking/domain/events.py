from typing import ClassVar

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from uuid import UUID

from ...shared.domain.events import Event


@dataclass(frozen=True, kw_only=True)
class WorklogCreated(Event):
    """Создана запись о потраченном времени"""

    event_type: ClassVar[str] = "timetracking.worklog.create"

    worklog_id: UUID
    ticket_id: UUID | None = None
    task_id: UUID | None = None
    user_id: UUID
    hours_spent: Decimal
    entry_date: date


@dataclass(frozen=True, kw_only=True)
class WorklogSubmitted(Event):
    """Запись отправлена на согласование"""

    event_type: ClassVar[str] = "timetracking.worklog.submit"

    worklog_id: UUID
    ticket_id: UUID | None = None
    task_id: UUID | None = None
    user_id: UUID
    hours_spent: Decimal


@dataclass(frozen=True, kw_only=True)
class WorklogApproved(Event):
    """Потраченные часы согласованы"""

    event_type: ClassVar[str] = "worklogs.approve"

    worklog_id: UUID
    ticket_id: UUID | None = None
    task_id: UUID | None = None
    user_id: UUID
    hours_spent: Decimal
    entry_date: date
    approved_by: UUID


@dataclass(frozen=True, kw_only=True)
class WorklogRejected(Event):
    """Запись отклонена"""

    event_type: ClassVar[str] = "timetracking.worklog.reject"

    worklog_id: UUID
    rejected_by: UUID
    hours_spent: Decimal
    reason: str


@dataclass(frozen=True, kw_only=True)
class WorklogRemoved(Event):
    """Запись удалена"""

    event_type: ClassVar[str] = "timetracking.worklog.remove"

    worklog_id: UUID
    deleted_by: UUID


# =================================== События для ЛУРВ ===================================


@dataclass(frozen=True, kw_only=True)
class TimesheetSubmitted(Event):
    """ЛУРВ отправлен на согласование"""

    event_type: ClassVar[str] = "timetracking.timesheet.submit"

    timesheet_id: UUID
    user_id: UUID
    total_hours: Decimal
    submitted_at: date


@dataclass(frozen=True, kw_only=True)
class TimesheetApproved(Event):
    """ЛУРВ согласован"""

    event_type: ClassVar[str] = "timetracking.timesheet.approve"

    timesheet_id: UUID
    approved_by: UUID
    approved_at: date
    total_hours: Decimal


@dataclass(frozen=True, kw_only=True)
class TimesheetRejected(Event):
    """ЛУРВ отклонён"""

    event_type: ClassVar[str] = "timetracking.timesheet.reject"

    timesheet_id: UUID
    rejected_by: UUID
    reason: str
