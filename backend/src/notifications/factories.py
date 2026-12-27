from uuid import UUID

from src.core.settings import settings
from src.tickets.domain.events import TicketAssigned, TicketCreated, TicketStatusChanged

from .domain.entities import Notification
from .domain.vo import NotificationType


class NotificationFactory:
    """Фабрика для создания уведомлений из доменных событий."""

    @staticmethod
    def from_ticket_created(event: TicketCreated, targets: list[UUID]) -> list[Notification]:
        return [
            Notification(
                user_id=target,
                title="Новая заявка",
                message=f"Создана заявка #{event.number} «{event.title}».",
                type=NotificationType.TICKET_CREATED,
                data={
                    "ticket_id": f"{event.ticket_id}",
                    "number": str(event.number),
                    "title": event.title,
                    "ticket_title": event.title,
                    "ticket_url": f"{settings.frontend_url}/tickets/{event.number}",
                    "app_name": settings.app.name,
                    "support_email": settings.mail.support_email,
                },
            )
            for target in targets
        ]

    @staticmethod
    def from_ticket_assigned(event: TicketAssigned, targets: list[UUID]) -> list[Notification]:

        return [
            Notification(
                user_id=target,
                title="Исполнитель снят" if event.assignee_id is None else "Изменился исполнитель заявки",
                message=(f"С заявки #{event.number} снят исполнитель." if event.assignee_id is None
                         else f"Для заявки #{event.number} назначен исполнитель."),
                type=NotificationType.TICKET_ASSIGNED,
                data={
                    "ticket_id": str(event.ticket_id),
                    "number": str(event.number),  # ← Исправить здесь
                    "title": event.title,
                    "ticket_title": event.title,
                    "ticket_url": f"{settings.frontend_url}/tickets/{event.number}",
                    "assigned_by": str(event.assigned_by),
                    "assignee_id": str(event.assignee_id) if event.assignee_id else None,
                    "old_assignee": (
                        None if event.old_assignee is None else str(event.old_assignee)
                    ),
                    "app_name": settings.app.name,
                    "support_email": settings.mail.support_email,
                },
            )
            for target in targets
        ]

    @staticmethod
    def from_ticket_status_changed(event: TicketStatusChanged, targets: list[UUID]) -> list[Notification]:
        labels = {
            "new": "Новая", "open": "Открыта", "pending_approval": "На согласовании",
            "in_progress": "В работе", "waiting": "Ожидает ответа", "paused": "На паузе",
            "resolved": "Решена", "closed": "Закрыта", "reopened": "Переоткрыта",
            "rejected": "Отклонена", "canceled": "Отменена",
        }
        status_label = labels.get(event.new_status.value, event.new_status.value)
        
        return [
            Notification(
                user_id=target,
                title="Статус заявки изменён",
                message=f"Статус заявки #{event.number} изменён на «{status_label}».",
                type=NotificationType.TICKET_STATUS_CHANGED,
                data={
                    "ticket_id": f"{event.ticket_id}",
                    "number": str(event.number),
                    "ticket_title": f"Ticket #{event.number}",
                    "ticket_url": f"{settings.frontend_url}/tickets/{event.number}",
                    "old_status": labels.get(event.old_status.value, event.old_status.value),
                    "new_status": status_label,
                    "changed_by": f"{event.changed_by}",
                    "app_name": settings.app.name,
                    "support_email": settings.mail.support_email,
                },
            )
            for target in targets
        ]
