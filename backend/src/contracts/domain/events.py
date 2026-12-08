from typing import ClassVar

from dataclasses import dataclass
from uuid import UUID

from ...shared.domain.events import Event
from .vo import HoursPackageType


@dataclass(frozen=True, kw_only=True)
class HoursConsumed(Event):
    """Часы списаны"""

    event_type: ClassVar[str] = "contracts.hours.consume"

    contract_id: UUID
    ticket_id: UUID
    user_id: UUID
    hours: float
    remaining_hours: float


@dataclass(frozen=True, kw_only=True)
class ContractPackageAdded(Event):
    """Добавлен новый пакет часов"""

    event_type: ClassVar[str] = "contracts.package.add"

    contract_id: UUID
    package_type: HoursPackageType
    hours: float
    added_by: UUID


@dataclass(frozen=True, kw_only=True)
class ContractSuspended(Event):
    """Договор приостановлен"""

    event_type: ClassVar[str] = "contracts.suspend"

    contract_id: UUID
    reason: str
    suspended_by: UUID


@dataclass(frozen=True, kw_only=True)
class ContractReactivated(Event):
    """Договор возобновлён"""

    event_type: ClassVar[str] = "contracts.reactivate"

    contract_id: UUID
    reactivated_by: UUID


@dataclass(frozen=True, kw_only=True)
class ContractClosed(Event):
    """Договор закрыт"""

    event_type: ClassVar[str] = "contracts.close"

    contract_id: UUID
    closed_by: UUID
