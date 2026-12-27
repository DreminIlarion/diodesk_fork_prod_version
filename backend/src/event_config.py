from typing import TypeVar

from src.iam.domain.events import PasswordChanged, PasswordResetRequested, UserInvited

from .shared.domain.events import Event
from .tasks.domain.events import TaskAssigned, TaskReviewRequested, TaskStatusChanged
from .tickets.domain.events import CommentAdded, TicketAssigned, TicketCreated, TicketStatusChanged
from .timetracking.domain.events import WorklogApproved

EventT = TypeVar("EventT", bound=Event)

# Маппинг доменных событий к топикам в которых они будут обработаны (очереди)
EVENT_TOPIC_MAP: dict[type[EventT], str] = {
    TaskAssigned: TaskAssigned.event_type,
    TaskReviewRequested: TaskReviewRequested.event_type,
    TaskStatusChanged: TaskStatusChanged.event_type,
    TicketCreated: "tickets.create",
    TicketAssigned: "tickets.assigned",
    CommentAdded: CommentAdded.event_type,
    TicketStatusChanged: "tickets.status_changed",
    WorklogApproved: "worklogs.approve",
    UserInvited: "user.invite",
    PasswordResetRequested: PasswordResetRequested.event_type,
    PasswordChanged: PasswordChanged.event_type,
}

OUTBOX_CHANNEL = "desk_outbox"
