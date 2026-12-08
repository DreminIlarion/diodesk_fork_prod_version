from typing import ClassVar

from dataclasses import dataclass
from uuid import UUID

from ddf.domain.models.entity import Event

from .vo import Email, UserRole


@dataclass(frozen=True, kw_only=True)
class UserInvited(Event):
    """
    Пользователю отправлено приглашение.
    """

    event_type: ClassVar[str] = "user.invite"

    invitation_id: UUID
    email: Email
    granted_roles: set[UserRole]
    counterparty_id: UUID | None = None
    invited_by: UUID
