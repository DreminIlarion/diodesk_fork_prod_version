from typing import Annotated

from fastapi import Depends
from faststream.rabbit import RabbitQueue, RabbitRouter

from ...projects.infra.models import ProjectOrm
from ...tasks.domain.events import TaskAssigned, TaskReviewRequested, TaskStatusChanged
from ...tasks.domain.vo import TaskStatus
from ...tasks.infra.models import TaskOrm
from ...tickets.infra.models import TicketOrm
from ...tickets.domain.vo import CommentType
from ...tickets.domain.events import CommentAdded, TicketAssigned, TicketCreated, TicketStatusChanged
from ..dependencies import get_notification_service, get_target_resolver
from ..domain.entities import Notification
from ..domain.vo import NotificationType
from ..factories import NotificationFactory
from ..resolvers import TargetResolver
from ..services import NotificationService

router = RabbitRouter()


@router.subscriber(queue=RabbitQueue("tickets.create", durable=True))
async def on_ticket_created(
        event: TicketCreated,
        target_resolver: Annotated[TargetResolver, Depends(get_target_resolver)],
        service: Annotated[NotificationService, Depends(get_notification_service)],
) -> None:
    targets = await target_resolver.get_targets(event)
    notifications = NotificationFactory.from_ticket_created(event, targets)
    for notification in notifications:
        await service.notify(notification, event.counterparty_id)


@router.subscriber(queue=RabbitQueue("tickets.status_changed", durable=True))
async def on_ticket_status_changed(
        event: TicketStatusChanged,
        service: Annotated[NotificationService, Depends(get_notification_service)],
) -> None:
    ticket = await service.session.get(TicketOrm, event.ticket_id)
    if not ticket or ticket.deleted_at:
        return
    targets = {ticket.reporter_id, ticket.assignee_id} - {None, event.changed_by}
    for notification in NotificationFactory.from_ticket_status_changed(event, list(targets)):
        notification.data.update(title=ticket.title, ticket_title=ticket.title)
        await service.notify(notification, ticket.counterparty_id)


@router.subscriber(queue=RabbitQueue("tickets.comment.add", durable=True))
async def on_comment_added(
        event: CommentAdded,
        service: Annotated[NotificationService, Depends(get_notification_service)],
) -> None:
    if not event.is_public or event.comment_type != CommentType.PUBLIC:
        return
    ticket = await service.session.get(TicketOrm, event.ticket_id)
    if not ticket or ticket.deleted_at:
        return
    targets = {ticket.reporter_id, ticket.assignee_id} - {None, event.author_id}
    for user_id in targets:
        await service.notify(Notification(
            user_id=user_id, type=NotificationType.COMMENT_ADDED,
            title="Новое сообщение по заявке",
            message=f"В чате заявки #{ticket.number} появилось сообщение.",
            data={"number": str(ticket.number), "ticket_title": ticket.title,
                  "ticket_id": str(ticket.id), "comment_id": str(event.comment_id)},
        ), ticket.counterparty_id)


@router.subscriber(queue=RabbitQueue("tickets.assigned", durable=True))
async def on_ticket_assigned(
        event: TicketAssigned,
        target_resolver: Annotated[TargetResolver, Depends(get_target_resolver)],
        service: Annotated[NotificationService, Depends(get_notification_service)],
) -> None:
    targets = await target_resolver.get_targets(event)
    ticket = await service.session.get(TicketOrm, event.ticket_id)
    if not ticket or ticket.deleted_at:
        return
    if ticket.reporter_id and ticket.reporter_id != event.assigned_by:
        targets = list(set(targets) | {ticket.reporter_id})
    notifications = NotificationFactory.from_ticket_assigned(event, targets)
    for notification in notifications:
        await service.notify(notification, ticket.counterparty_id)


REVIEW_RESULTS = {
    TaskStatus.DONE: (NotificationType.TASK_APPROVED, "Ваша задача прошла проверку"),
    TaskStatus.TO_FIX: (NotificationType.TASK_RETURNED, "Задачу вернули вам на доработку"),
    TaskStatus.TO_TEST: (NotificationType.TASK_TESTING, "После проверки задачу передали на тестирование"),
}


async def notify_task(service, event, recipient, actor, kind, action):
    if not recipient or recipient == actor:
        return
    task = await service.session.get(TaskOrm, event.task_id)
    if not task or task.deleted_at:
        return
    if kind == NotificationType.TASK_REVIEW_REQUESTED:
        if task.reviewer_id != recipient or task.status != TaskStatus.TO_REVIEW:
            return
    elif task.assignee_id != recipient:
        return

    ticket = await service.session.get(TicketOrm, task.ticket_id) if task.ticket_id else None
    company = ticket.counterparty_id if ticket else None
    if not company and task.project_id:
        project = await service.session.get(ProjectOrm, task.project_id)
        company = project.counterparty_id if project else None
    await service.notify(Notification(
        user_id=recipient, type=kind, title=action, message=f"#{task.number} · {task.title}",
        data={"task_id": str(task.id), "number": str(task.number), "task_title": task.title,
              "action": action, "actor_id": str(actor)},
    ), company)


ServiceDep = Annotated[NotificationService, Depends(get_notification_service)]


@router.subscriber(queue=RabbitQueue(TaskAssigned.event_type, durable=True))
async def on_task_assigned(event: TaskAssigned, service: ServiceDep):
    await notify_task(service, event, event.new_assignee, event.assigned_by,
                      NotificationType.TASK_ASSIGNED, "Вас назначили исполнителем задачи")


@router.subscriber(queue=RabbitQueue(TaskReviewRequested.event_type, durable=True))
async def on_task_review(event: TaskReviewRequested, service: ServiceDep):
    await notify_task(service, event, event.reviewer_id, event.requested_by,
                      NotificationType.TASK_REVIEW_REQUESTED, "Вам назначили задачу на проверку")


@router.subscriber(queue=RabbitQueue(TaskStatusChanged.event_type, durable=True))
async def on_task_result(event: TaskStatusChanged, service: ServiceDep):
    if event.old_status == TaskStatus.TO_REVIEW and event.new_status in REVIEW_RESULTS:
        await notify_task(service, event, event.assignee_id, event.changed_by,
                          *REVIEW_RESULTS[event.new_status])
