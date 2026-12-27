from typing import Annotated, Literal

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from ddf.application.dtos import QueryDTO
from fastapi import Body
from pydantic import AliasChoices, BaseModel, Field, NonNegativeFloat, NonNegativeInt

from src.iam.schemas import UserReference
from src.media.schemas import AttachmentResponse
from src.projects.schemas import ProjectReference
from src.shared.domain.vo import Priority, Tag
from src.shared.schemas import Page
from src.tickets.schemas import TicketPreview

from .domain.vo import ReviewDecision, TaskStatus

NewStatus = Annotated[
    TaskStatus, Body(..., embed=True, description="Новый статус задачи")
]
AssigneeId = Annotated[
    UUID,
    Body(..., embed=True, description="ID пользователя, которого нужна назначить исполнителем")
]
ReviewerId = Annotated[
    UUID,
    Body(..., embed=True, description="ID пользователя, который должен проверить задачу")
]
ReviewDecision = Annotated[
    ReviewDecision, Body(..., embed=True, description="Принятое решение на ревью")
]


class TaskRelationFields(BaseModel):
    parent_task_id: UUID | None = Field(
        None,
        validation_alias=AliasChoices("parentTaskId", "parent_task_id"),
        serialization_alias="parentTaskId",
    )
    subtasks: list[UUID] = Field(default_factory=list)
    related_tasks: list[UUID] = Field(
        default_factory=list,
        validation_alias=AliasChoices("relatedTasks", "related_tasks"),
        serialization_alias="relatedTasks",
    )


class TaskParentUpdate(BaseModel):
    parent_task_id: UUID | None = Field(
        ...,
        validation_alias=AliasChoices("parentTaskId", "parent_task_id"),
        serialization_alias="parentTaskId",
    )


class TaskBriefResponse(BaseModel):
    id: UUID
    number: str
    title: str
    status: TaskStatus


class TaskBase(BaseModel):
    ticket_id: UUID | None = Field(None, description="Тикет на основе которого создана задача")
    project_id: UUID | None = Field(None, description="Проект в рамках которого создана задача")
    stage_id: UUID | None = Field(
        None,
        description="Этап проекта, к которому относится задача (требует project_id)",
    )
    title: str = Field(..., description="Тема задачи")
    description: str | None = Field(None, description="Постановка задачи")
    priority: Priority = Field(..., description="Приоритет задачи")
    story_points: int | None = Field(
        None,
        ge=1,
        le=21,
        description="Оценка сложности задачи, где 1 очень легко, а 21 максимально сложно"
    )
    assignee_id: UUID | None = Field(None, description="Исполнитель задачи")
    reviewer_id: UUID | None = Field(None, description="Ответственный за задачу")
    estimated_hours: Decimal | None = Field(
        None, description="Предварительная оценка трудозатрат в часах"
    )
    due_date: date | None = Field(None, description="Срок выполнения (deadline)")
    planned_start: date | None = Field(None, description="Плановое начало")
    tags: list[Tag] = Field(default_factory=list, description="Теги для маркировки и поиска")


class TaskCreate(TaskBase):
    """
    Создать задачу.
    """

    mark_as_todo: bool = Field(False, description="Готова ли задача к выполнению")
    parent_task_id: UUID | None = Field(
        None,
        validation_alias=AliasChoices("parentTaskId", "parent_task_id"),
        serialization_alias="parentTaskId",
    )


class TaskResponse(TaskBase, TaskRelationFields):
    """
    Представление задачи.
    """

    id: UUID = Field(..., description="Уникальный ID задачи")
    created_at: datetime = Field(..., description="Дата создания задачи")
    updated_at: datetime = Field(..., description="Дата обновления задачи")
    is_archived: bool = Field(..., description="Перенесена ли задача в архив")
    number: str = Field(
        ...,
        description="Уникальный номер задачи",
        examples=["PRJ-26-00000001-001", "TASK-001"]
    )
    status: TaskStatus = Field(..., description="Текущий cтатус задачи")
    actual_hours: Decimal = Field(..., description="Потрачено часов (факт)")
    started_at: datetime | None = Field(None, description="Дата начала выполнения задачи")
    completed_at: datetime | None = Field(None, description="Дата завершения задачи")
    working_since: datetime | None = Field(
        None, description="Время начала работы последней рабочей сессии"
    )
    created_by: UUID = Field(..., description="Пользователь создавший задачу")
    attachments: list[AttachmentResponse] = Field(
        default_factory=list, description="Медиа контент приложенный к задаче"
    )
    source_ticket: TicketPreview | None = Field(
        None,
        description="Заявка, на основании которой создана задача",
    )
    source_ticket_reporter: UserReference | None = Field(
        None,
        description="Инициатор заявки, на основании которой создана задача",
    )
    project: ProjectReference | None = Field(
        None,
        description="Проект задачи",
    )


class TaskUpdate(BaseModel):
    """
    Отредактировать задачу.
    """

    title: str | None = Field(None, description="Тема задачи")
    description: str | None = Field(None, description="Формулировка задачи")
    priority: Priority | None = Field(None, description="")
    story_points: int | None = Field(
        None,
        ge=1,
        le=21,
        description="Story points для оценки сложности задачи"
    )
    estimated_hours: NonNegativeFloat | None = Field(
        None, description="Предварительное время выполнения"
    )
    actual_hours: NonNegativeFloat | None = Field(None, description="Фактические трудозатраты (часы)")
    due_date: date | None = Field(None, description="Срок выполнения (deadline)")
    planned_start: date | None = Field(None, description="Плановое начало")
    stage_id: UUID | None = Field(None, description="Этап проекта")


class TaskViewResponse(TaskRelationFields):
    """
    Облегчённая модель для представления задачи.
    """

    id: UUID = Field(..., description="Уникальный ID задачи")
    created_at: datetime = Field(..., description="Дата создания задачи")
    updated_at: datetime = Field(..., description="Дата обновления задачи")

    number: str = Field(
        ..., description="Уникальный номер задачи", examples=["PRJ-26-00000001-001", "TASK-001"]
    )
    title: str = Field(..., description="Тема задачи")
    description: str | None = Field(None, description="Описание задачи") 
    priority: Priority = Field(..., description="Приоритет задачи")
    story_points: int | None = Field(
        None,
        ge=1,
        le=21,
        description="Оценка сложности задачи, где 1 очень легко, а 21 максимально сложно",
    )
    estimated_hours: Decimal | None = Field(None, description="Предварительные трудозатраты (часы)")  
    actual_hours: Decimal | None = Field(None, description="Факт потраченных часов")

    started_at: datetime | None = Field(None, description="Дата начала выполнения")
    completed_at: datetime | None = Field(None, description="Дата завершения задачи")
    working_since: datetime | None = Field(None, description="Время начала текущей рабочей сессии")

    assignee_id: UUID | None = Field(None, description="Исполнитель задачи")
    reviewer_id: UUID | None = Field(
        None,
        description="Проверяющий задачу",
    )
    status: TaskStatus = Field(..., description="Текущий cтатус задачи")
    due_date: date | None = Field(None, description="Срок выполнения (deadline)")
    planned_start: date | None = Field(None, description="Плановое начало")

    ticket_id: UUID | None = Field(None, description="Тикет на основе которого создана задача")
    attachments: list[AttachmentResponse] = Field(default_factory=list, description="Вложения")
    project_id: UUID | None = Field(None, description="Проект в рамках которого создана задача")
    stage_name: str | None = Field(None, description="Название этапа проекта")
    stage_id: UUID | None = Field(None, description="Этап проекта")
    tag: list[Tag] = Field(default_factory=list, description="Теги для маркировки и поиска")

    source_ticket: TicketPreview | None = Field(
        None,
        description="Заявка, на основании которой создана задача",
    )
    source_ticket_reporter: UserReference | None = Field(
        None,
        description="Инициатор заявки, на основании которой создана задача",
    )
    project: ProjectReference | None = Field(
        None,
        description="Проект задачи",
    )


# ==============================
# Канбан доски с задачами
# ==============================


class KanbanContext(BaseModel):
    type: Literal[
        "project",
        "ticket",
        "internal",
        "assignee",
        "my",
    ] = Field(..., description="Контекст просмотра задач на Kanban-доске")


class ProjectKanbanContext(KanbanContext):
    type: Literal["project"] = "project"
    project_id: UUID = Field(..., description="ID проекта")


class TicketKanbanContext(KanbanContext):
    type: Literal["ticket"] = "ticket"
    ticket_id: UUID = Field(..., description="ID тикета")


class InternalKanbanContext(KanbanContext):
    type: Literal["internal"] = "internal"


class AssigneeKanbanContext(KanbanContext):
    type: Literal["assignee"] = "assignee"
    assignee_id: UUID = Field(..., description="ID исполнителя задачи")


class MyTasksKanbanContext(KanbanContext):
    type: Literal["my"] = "my"


KanbanContextType = Annotated[
    (
        ProjectKanbanContext
        | TicketKanbanContext
        | InternalKanbanContext
        | AssigneeKanbanContext
        | MyTasksKanbanContext
    ),
    Field(discriminator="type"),
]


class KanbanSearchRequest(BaseModel):
    """Расширенный запрос канбан-доски с DDF DSL."""

    context: KanbanContextType = Field(
        ...,
        description="Контекст просмотра канбан-доски",
    )
    query: QueryDTO | None = Field(
        None,
        description="DDF DSL фильтр задач",
    )


class KanbanColumn(BaseModel):
    """Колонка канбан доски, соответствующая статусу задачи"""

    status: TaskStatus = Field(..., description="Статус задачи")
    label: str = Field(..., description="Русское название статуса для UI", examples=["В работе"])
    tasks: Page[TaskViewResponse] = Field(..., description="Список задач")


class KanbanBoard(BaseModel):
    """Канбан доска с задачами"""

    context: KanbanContextType = Field(..., description="Контекст просмотра доски")
    columns: list[KanbanColumn] = Field(default_factory=list, description="Колонки Kanban")

    total_tasks: NonNegativeInt = Field(..., description="Всего задач")
