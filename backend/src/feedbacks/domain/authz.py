from src.iam.domain.authz import AllOf, AnyOf, PermissionResult, Subject
from src.iam.domain.rules import IsAdminRule
from src.tickets.domain.entities import Ticket

from .entities import Feedback
from .rules import (
    IsCustomerRule,
    IsFeedbackAuthorRule,
    IsTicketClosedRule,
    IsTicketReporterRule,
)


class FeedbackAuthZService:
    """
    Доменный сервис авторизации для отзывов.
    Собирает атомарные правила в политики доступа для конкретных действий.
    """

    def can_create_feedback(
            self,
            subject: Subject,
            ticket: Ticket,
    ) -> PermissionResult:
        """
        Проверяет, может ли субъект оставить отзыв по тикету.
        """

        policy = AllOf(
            IsTicketClosedRule(ticket),
            AnyOf(IsAdminRule(subject), AllOf(IsCustomerRule(subject), IsTicketReporterRule(subject, ticket))),
        )
        return policy.check()
    
    @staticmethod
    def can_view_feedback(
        subject: Subject,
        feedback: Feedback | None = None,
    ) -> PermissionResult:
        """
        Проверяет, может ли субъект посмотреть отзыв или список отзывов.
        """

        if feedback is None:
            return PermissionResult(True)

        if subject.has_any_role(["customer", "customer_admin"]):
            return IsFeedbackAuthorRule(subject, feedback).check()
        return PermissionResult(True)
    
    @staticmethod
    def can_update_feedback(
        subject: Subject, 
        feedback: Feedback,
    ) -> PermissionResult:
        """
        Проверяет, может ли субъект редактировать отзыв.
        """

        return AnyOf(
            IsAdminRule(subject), AllOf(IsCustomerRule(subject), IsFeedbackAuthorRule(subject, feedback))
        ).check()

    @staticmethod
    def can_archive_feedback(
        subject: Subject,
        feedback: Feedback,
    ) -> PermissionResult:
        """
        Проверяет может ли субъект архивировать отзыв.
        """

        return IsAdminRule(subject).check()

