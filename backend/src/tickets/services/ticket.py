import inspect
from collections.abc import Callable
from dataclasses import dataclass, replace
from uuid import UUID

from src.activity_logs.recorder import ActivityLogRecorder
from src.crm.domain.entities import Counterparty
from src.crm.domain.repo import CounterpartyRepository
from src.iam.domain.authz import Subject
from src.iam.domain.entities import User
from src.iam.domain.vo import UserRole
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.repos import UserRepository
from src.projects.domain.entities import Project
from src.projects.domain.repos import ProjectRepository
from src.shared.domain.events import EventPublisher
from src.shared.domain.exceptions import NotFoundError
from src.shared.domain.repos import UnitOfWork, finalize, get_or_raise_404
from src.shared.domain.vo import Tag

from ..domain.authz import TicketAuthZService
from ..domain.entities import Ticket
from ..domain.repos import TicketRepository
from ..domain.vo import ProjectKey, TicketAction, TicketNumber
from ..mappers import map_ticket_to_response
from ..schemas import TicketCreate, TicketEdit, TicketResponse


@dataclass(frozen=True)
class TicketCreationContext:
    """
    Необходимый контекст для создания тикета.
    """

    project_id: UUID | None = None
    project_owner_id: UUID | None = None
    project_key: ProjectKey | None = None
    counterparty_id: UUID | None = None
    counterparty_name: str | None = None
    stage_id: UUID | None = None


class TicketService:
    def __init__(
            self,
            uow: UnitOfWork,
            ticket_repo: TicketRepository,
            project_repo: ProjectRepository,
            user_repo: UserRepository,
            counterparty_repo: CounterpartyRepository,
            ticket_authz_service: TicketAuthZService,
            activity_log_recorder: ActivityLogRecorder,
            event_publisher: EventPublisher,
    ) -> None:
        self.uow = uow
        self.ticket_repo = ticket_repo
        self.project_repo = project_repo
        self.user_repo = user_repo
        self.counterparty_repo = counterparty_repo
        self.ticket_authz_service = ticket_authz_service
        self.activity_log_recorder = activity_log_recorder
        self.event_publisher = event_publisher

    async def _determine_creation_context(self, data: TicketCreate) -> TicketCreationContext:
        """
        Определение контекста создания тикета и валидация входных данных

        - Если указан project_id, то counterparty_id подтягивается из проекта.
        - Если указан counterparty_id, то используется напрямую.
        - Если не указан ни project_id, ни counterparty_id, то контекст зануляется.
        """

        if data.project_id is not None and data.counterparty_id is not None:
            raise ValueError("Only one of the project or counterparty must be specified")

        if data.project_id is not None:
            project = await get_or_raise_404(self.project_repo.read, data.project_id, Project)

            if data.stage_id is not None and project.find_stage(data.stage_id) is None:
                raise NotFoundError(
                    f"Stage with ID {data.stage_id} does not exist "
                    f"in project {project.id}"
                )

            return TicketCreationContext(
                project_id=data.project_id,
                stage_id=data.stage_id,
                project_key=project.key,
                project_owner_id=project.owner_id,
                counterparty_id=project.counterparty_id,
                counterparty_name=None,
            )

        if data.stage_id is not None and data.project_id is None:
            raise ValueError("Stage cannot be specified without project")

        if data.counterparty_id is not None:
            counterparty = await get_or_raise_404(
                self.counterparty_repo.read, data.counterparty_id, Counterparty,
            )

            return TicketCreationContext(
                project_id=None,
                project_key=None,
                counterparty_id=counterparty.id,
                counterparty_name=counterparty.name,
            )

        return TicketCreationContext(
            project_id=None,
            project_key=None,
            counterparty_id=None,
            counterparty_name=None,
        )

    async def create(self, data: TicketCreate, current_subject: Subject) -> TicketResponse:

        context = await self._determine_creation_context(data)

        customer = current_subject.has_any_role(UserRole.customer_roles())
        if customer:
            if not current_subject.counterparty_id:
                raise PermissionDeniedError("Customer must be associated with a counterparty")
            own_company = context.counterparty_id == current_subject.counterparty_id
            if data.reporter_id != current_subject.id and (
                not own_company or not current_subject.has_role(UserRole.CUSTOMER_ADMIN)
            ):
                raise PermissionDeniedError("Customers can only submit their own tickets")

        # Check the original project scope before deriving the ticket's company.
        permission = await self.ticket_authz_service.can_create_ticket(
            subject=current_subject,
            counterparty_id=context.counterparty_id,
            project_id=context.project_id,
            project_owner_id=context.project_owner_id,
        )
        if not permission.allowed:
            raise PermissionDeniedError(permission.reason)

        if customer and context.project_id:
            context = replace(context, counterparty_id=current_subject.counterparty_id)

        total = await self.ticket_repo.get_total(
            project_id=data.project_id, counterparty_id=data.counterparty_id
        )
        number = TicketNumber.create(
            total,
            project_key=context.project_key,
            counterparty_name=context.counterparty_name,
        )

        tags = [Tag(name=tag.name, color=tag.color) for tag in data.tags]
        ticket = Ticket.create(
            number=number,
            created_by=current_subject.id,
            reporter_id=data.reporter_id,
            title=data.title,
            description=data.description,
            priority=data.priority,
            ticket_type=data.type,  # ← было type, стало ticket_type
            project_id=context.project_id,
            created_by_role=current_subject.roles[0] if current_subject.roles else None,
            counterparty_id=context.counterparty_id,
            product_id=data.product_id,
            work_type=data.work_type,
            tags=tags,
            stage_id=context.stage_id,
        )
        await self.ticket_repo.create(ticket)
        await finalize(
            self.uow, ticket,
            activity_recorder=self.activity_log_recorder,
            event_publisher=self.event_publisher,
        )

        return map_ticket_to_response(ticket)

    async def edit(
            self, ticket_id: UUID, data: TicketEdit, current_subject: Subject,
    ) -> TicketResponse:

        ticket = await get_or_raise_404(self.ticket_repo.read, ticket_id, Ticket)

        permission = self.ticket_authz_service.can_edit_ticket(
            subject=current_subject, ticket=ticket,
        )
        if not permission.allowed:
            raise PermissionDeniedError(permission.reason)

        if data.stage_id is not None:
            if ticket.project_id is None:
                raise ValueError("Stage cannot be specified for ticket without project")

            project = await get_or_raise_404(
                self.project_repo.read,
                ticket.project_id,
                Project,
            )

            if project.find_stage(data.stage_id) is None:
                raise NotFoundError(
                    f"Stage with ID {data.stage_id} does not exist "
                    f"in project {project.id}"
                )

        tags = (
            None if data.tags is None else
            [Tag(name=tag.name, color=tag.color) for tag in data.tags]
        )
        ticket.edit(
            edited_by=current_subject.id,
            title=data.title,
            description=data.description,
            priority=data.priority,
            tags=tags,
            stage_id=data.stage_id,
        )
        await self.ticket_repo.update(ticket)
        await finalize(
            self.uow, ticket,
            activity_recorder=self.activity_log_recorder,
            event_publisher=self.event_publisher,
        )

        return map_ticket_to_response(ticket)

    async def delete_permanently(self, ticket_id: UUID, number: str, current_subject: Subject) -> None:
        if not current_subject.is_user or UserRole.ADMIN not in current_subject.roles:
            raise PermissionDeniedError("Только администратор может удалить заявку")
        await self.ticket_repo.delete_permanently(ticket_id, number, current_subject.id)
        await self.uow.commit()

    async def archive(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """
        Перенести заявку в архив.
        """

        ticket = await get_or_raise_404(self.ticket_repo.read, ticket_id, Ticket)

        permission = await self.ticket_authz_service.can_archive_ticket(
            subject=current_subject, ticket=ticket,
        )
        if not permission.allowed:
            raise PermissionDeniedError(permission.reason)

        ticket.archive(archived_by=current_subject.id)
        await self.ticket_repo.update(ticket)
        await finalize(
            self.uow, ticket,
            activity_recorder=self.activity_log_recorder,
            event_publisher=self.event_publisher,
        )

        return map_ticket_to_response(ticket)

    async def pause(self, ticket_id: UUID, current_subject: Subject, reason: str) -> TicketResponse:
        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_track_ticket,
            action=lambda t: t.pause(reason=reason, paused_by=current_subject.id),
        )

    async def wait(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """Ожидание ответа от клиента."""

        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_track_ticket,
            action=lambda t: t._perform(  # noqa: SLF001
                TicketAction.WAIT,
                current_subject.id,
            ),
        )

    async def _execute(
            self,
            ticket_id: UUID,
            current_subject: Subject,
            authz: Callable,
            action: Callable[[Ticket], None],
    ) -> TicketResponse:
        ticket = await get_or_raise_404(self.ticket_repo.read, ticket_id, Ticket)

        result = authz(current_subject, ticket)
        permission = await result if inspect.isawaitable(result) else result

        if not permission.allowed:
            raise PermissionDeniedError(permission.reason)

        action(ticket)
        await self.ticket_repo.update(ticket)

        await finalize(
            self.uow, ticket,
            activity_recorder=self.activity_log_recorder,
            event_publisher=self.event_publisher,
        )

        return map_ticket_to_response(ticket)

    async def assign(
            self, ticket_id: UUID, assignee_id: UUID | None, current_subject: Subject,
    ) -> TicketResponse:
        """
        Назначить исполнителя на заявку.
        """

        ticket = await get_or_raise_404(self.ticket_repo.read, ticket_id, Ticket)
        assignee = (await get_or_raise_404(self.user_repo.read, assignee_id, User)
                    if assignee_id is not None else None)

        permission = await self.ticket_authz_service.can_assign_ticket(
            subject=current_subject, ticket=ticket, assignee=assignee,
        )
        if not permission.allowed:
            raise PermissionDeniedError(permission.reason)

        ticket.assign(assignee_id=assignee_id, assigned_by=current_subject.id)
        await self.ticket_repo.update(ticket)
        await finalize(
            self.uow, ticket,
            activity_recorder=self.activity_log_recorder,
            event_publisher=self.event_publisher,
        )

        return map_ticket_to_response(ticket)

    async def submit_for_approval(
            self,
            ticket_id: UUID,
            current_subject: Subject,
    ) -> TicketResponse:
        """Отправить тикет на согласование."""

        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_edit_ticket,
            action=lambda t: t.submit_for_approval(current_subject.id),
        )

    async def approve(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """Согласовать тикет."""

        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_edit_ticket,
            action=lambda t: t.approve(current_subject.id),
        )

    async def start_progress(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """Взять тикет в работу."""

        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_track_ticket,
            action=lambda t: t.start_progress(current_subject.id),
        )

    async def resolve(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """Решить тикет."""

        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_track_ticket,
            action=lambda t: t.resolve(current_subject.id),
        )

    async def reopen(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """Переоткрыть тикет."""
        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_reopen_ticket,
            action=lambda t: t.reopen(current_subject.id),
        )

    async def close(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """Закрыть тикет."""

        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_close_ticket,
            action=lambda t: t.close(current_subject.id),
        )

    async def cancel(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """Отменить тикет."""

        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_cancel_ticket,
            action=lambda t: t.cancel(current_subject.id),
        )

    async def reject(self, ticket_id: UUID, current_subject: Subject) -> TicketResponse:
        """Отклонить тикет."""

        return await self._execute(
            ticket_id=ticket_id,
            current_subject=current_subject,
            authz=self.ticket_authz_service.can_reject_ticket,
            action=lambda t: t.reject(current_subject.id),
        )
