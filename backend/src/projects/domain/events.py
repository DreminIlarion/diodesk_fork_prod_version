from typing import ClassVar

from dataclasses import dataclass
from uuid import UUID

from src.shared.domain.events import Event


@dataclass(frozen=True, kw_only=True)
class ProjectCreated(Event):
    """Проект успешно создан"""

    event_type: ClassVar[str] = "projects.create"

    project_id: UUID
    name: str
    created_by: UUID
    owner_id: UUID
    counterparty_id: UUID | None = None


@dataclass(frozen=True, kw_only=True)
class ProjectMemberCreated(Event):
    """Участник добавлен в проект"""

    event_type: ClassVar[str] = "projects.member.create"

    project_id: UUID
    user_id: UUID
    created_by: UUID


@dataclass(frozen=True, kw_only=True)
class ProjectMemberRemoved(Event):
    """Участник проекта удалён"""

    event_type: ClassVar[str] = "projects.member.remove"

    project_id: UUID
    user_id: UUID
    removed_by: UUID


@dataclass(frozen=True, kw_only=True)
class ProjectArchived(Event):
    """Проект перенесён в архив"""

    event_type: ClassVar[str] = "projects.archive"

    project_id: UUID
    archived_by: UUID


@dataclass(frozen=True, kw_only=True)
class ProjectStageStarted(Event):
    """Начался новый этап проекта"""

    event_type: ClassVar[str] = "projects.stage.start"

    project_id: UUID
    stage_id: UUID
    started_by: UUID


@dataclass(frozen=True, kw_only=True)
class ProjectStageCompleted(Event):
    """Этап проекта успешно завершён"""

    event_type: ClassVar[str] = "projects.stage.complete"

    project_id: UUID
    stage_id: UUID
    completed_by: UUID


@dataclass(frozen=True, kw_only=True)
class ProjectStageSkipped(Event):
    """Этап проекта пропущен"""

    event_type: ClassVar[str] = "projects.stage.skip"

    project_id: UUID
    stage_id: UUID
    skipped_by: UUID
