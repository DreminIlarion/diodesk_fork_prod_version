from typing import ClassVar

from dataclasses import dataclass
from uuid import UUID

from src.shared.domain.events import Event


@dataclass(frozen=True, kw_only=True)
class FeedbackCreated(Event):
    """
    Клиент оставил отзыв по тикету.
    """

    event_type: ClassVar[str] = "feedbacks.create"

    feedback_id: UUID
    ticket_id: UUID
    author_id: UUID
    rating: int
    comment: str | None = None