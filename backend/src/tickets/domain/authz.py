from uuid import UUID

from src.iam.domain.authz import AllOf, AnyOf, PermissionResult, Subject
from src.iam.domain.entities import User
from src.iam.domain.rules import HasAnyUserRoleRule, IsAdminRule, IsStaffRule, IsSupportRule
from src.iam.domain.vo import UserRole
from src.iam.schemas import CurrentUser
from src.projects.domain.repos import ProjectMemberRepository
from src.projects.domain.rules import (
    HasAnyMemberRoleRule,
    IsMemberExistsRule,
    IsProjectOwnerOrManagerRule,
    IsProjectStaffRule,
)
from src.projects.domain.vo import MemberRole

from .entities import Ticket
from .rules import (
    IsTicketAssigneeRule,
    IsTicketCreatorRule,
    IsTicketReporterRule,
    SameCounterpartyRule,
)


def customer_can_view(subject, ticket) -> bool:
    return bool(
        subject.counterparty_id
        and subject.counterparty_id == ticket.counterparty_id
        and (UserRole.CUSTOMER_ADMIN in subject.roles or subject.id in (ticket.reporter_id, getattr(ticket, 'assignee_id', None)))
    )


class TicketAuthZService:
    def __init__(self, member_repo: ProjectMemberRepository) -> None:
        self.member_repo = member_repo

    async def can_create_ticket(
            self,
            subject: Subject,
            counterparty_id: UUID | None = None,
            project_id: UUID | None = None,
            project_owner_id: UUID | None = None,
    ) -> PermissionResult:
        rules = [IsAdminRule(subject), SameCounterpartyRule(subject, counterparty_id)]

        if project_id and project_owner_id == subject.id:
            return PermissionResult(True)

        if project_id:
            member = await self.member_repo.find(project_id, subject.id)
            rules.append(IsMemberExistsRule(member))

        return AnyOf(*rules).check()

    async def can_access_ticket(
        self,
        subject: Subject,
        ticket: Ticket,
        *,
        active_membership_only: bool = False,
    ) -> PermissionResult:
        if subject.has_any_role(UserRole.customer_roles()):
            return PermissionResult(customer_can_view(subject, ticket), "Ticket outside customer scope")
        rules = [
            IsStaffRule(subject),
            IsTicketReporterRule(subject, ticket),
            IsTicketCreatorRule(subject, ticket),
        ]
        customer_admin_rule = AllOf(
            HasAnyUserRoleRule(subject, required_roles=[UserRole.CUSTOMER_ADMIN]),
            SameCounterpartyRule(subject, ticket.counterparty_id)
        )
        rules.append(customer_admin_rule)

        if ticket.project_id:
            member = await self.member_repo.find(ticket.project_id, subject.id)
            if active_membership_only and member is not None and member.is_deleted:
                member = None
            rules.append(IsMemberExistsRule(member))

        return AnyOf(*rules).check()

    async def can_assign_ticket(
            self, subject: Subject, ticket: Ticket, assignee: User | None,
    ) -> PermissionResult:
        users_rule = AllOf(
            *[AnyOf(IsAdminRule(user), IsSupportRule(user)) for user in (subject, assignee) if user is not None]
        )
        rules = [users_rule]

        if ticket.project_id:
            assigner_member = await self.member_repo.find(ticket.project_id, subject.id)
            members = [assigner_member]
            if assignee is not None:
                members.append(await self.member_repo.find(ticket.project_id, assignee.id))

            members_rule = AllOf(
                *[
                    AllOf(IsMemberExistsRule(member), IsProjectStaffRule(member))
                    for member in members
                  ]
            )
            rules.append(members_rule)

        return AnyOf(*rules).check()

    async def can_archive_ticket(self, subject: Subject, ticket: Ticket) -> PermissionResult:
        rules = [
            IsAdminRule(subject),
            HasAnyUserRoleRule(subject, required_roles=[UserRole.SUPPORT_MANAGER, UserRole.SUPPORT_AGENT])
        ]

        if ticket.project_id:
            member = await self.member_repo.find(ticket.project_id, subject.id)
            rules.append(
                AllOf(IsMemberExistsRule(member), IsProjectOwnerOrManagerRule(member))
            )

        return AnyOf(*rules).check()

    @staticmethod
    def can_edit_ticket(subject: Subject, ticket: Ticket) -> PermissionResult:
        if subject.has_any_role(UserRole.customer_roles()):
            return PermissionResult(
                customer_can_view(subject, ticket) and (subject.has_role(UserRole.CUSTOMER_ADMIN) or subject.id == ticket.reporter_id),
                "Ticket outside customer scope",
            )
        rules = [
            IsAdminRule(subject),
            IsTicketReporterRule(subject, ticket),
            IsTicketCreatorRule(subject, ticket),
            HasAnyUserRoleRule(subject, required_roles=[UserRole.SUPPORT_MANAGER, UserRole.SUPPORT_AGENT]),
            AllOf(
                HasAnyUserRoleRule(subject, required_roles=[UserRole.CUSTOMER_ADMIN, UserRole.CUSTOMER]),
                SameCounterpartyRule(subject, ticket.counterparty_id)
            ),
        ]
        return AnyOf(*rules).check()    

    async def can_track_ticket(self, subject: Subject, ticket: Ticket) -> PermissionResult:
        """
        Может использоваться для авторизации действий:
         - start_progress
         - resolve
         - pause
        """

        rules = [
        IsAdminRule(subject),
        IsTicketAssigneeRule(subject, ticket),
        HasAnyUserRoleRule(subject, required_roles=[UserRole.SUPPORT_MANAGER, UserRole.SUPPORT_AGENT]),  # ← добавил сюда
        ]

        if ticket.project_id:
            member = await self.member_repo.find(ticket.project_id, subject.id)
            rules.append(
                HasAnyMemberRoleRule(
                    member, required_roles=[MemberRole.OWNER, MemberRole.MANAGER]
                )
            )

        return AnyOf(*rules).check()

    @staticmethod
    def can_reject_ticket(subject: Subject, ticket: Ticket) -> PermissionResult:
        return HasAnyUserRoleRule(subject, required_roles=[
            UserRole.ADMIN, UserRole.SUPPORT_AGENT, UserRole.SUPPORT_MANAGER,
        ]).check()

    @staticmethod
    def is_customer_author(subject: Subject | CurrentUser, ticket: Ticket) -> bool:
        return (
            (isinstance(subject, CurrentUser) or subject.is_user)
            and bool({UserRole.CUSTOMER, UserRole.CUSTOMER_ADMIN}.intersection(subject.roles))
            and subject.id in (ticket.reporter_id, getattr(ticket, 'assignee_id', None))
        )

    async def can_reopen_ticket(self, subject: Subject, ticket: Ticket) -> PermissionResult:
        if self.is_customer_author(subject, ticket):
            return PermissionResult(ticket.status.value == "resolved", "Only a proposed resolution can be declined")
        return await self.can_track_ticket(subject, ticket)

    async def can_close_ticket(self, subject: Subject, ticket: Ticket) -> PermissionResult:
        if self.is_customer_author(subject, ticket):
            return PermissionResult(True)
        if ticket.project_id:
            member = await self.member_repo.find(ticket.project_id, subject.id)

            project_rules = [
                AllOf(
                    HasAnyMemberRoleRule(member, required_roles=[MemberRole.CUSTOMER]),
                    IsTicketReporterRule(subject, ticket),
                ),
                AllOf(
                    HasAnyMemberRoleRule(member, required_roles=[MemberRole.CUSTOMER_MANAGER]),
                    SameCounterpartyRule(subject, ticket.counterparty_id)
                ),
                IsProjectStaffRule(member),
                HasAnyUserRoleRule(subject, required_roles=[UserRole.SUPPORT_MANAGER, UserRole.ADMIN, UserRole.SUPPORT_AGENT]),
            ]

            return AnyOf(*project_rules).check()

        rules = [
            AllOf(
                HasAnyUserRoleRule(subject, required_roles=[UserRole.CUSTOMER]),
                IsTicketReporterRule(subject, ticket),
            ),
            AllOf(
                HasAnyUserRoleRule(subject, required_roles=[UserRole.CUSTOMER_ADMIN]),
                SameCounterpartyRule(subject, ticket.counterparty_id),
            ),
            AllOf(
                HasAnyUserRoleRule(subject, required_roles=[UserRole.SUPPORT_AGENT]),
                IsTicketAssigneeRule(subject, ticket),
            ),
            HasAnyUserRoleRule(subject, required_roles=[UserRole.SUPPORT_MANAGER, UserRole.ADMIN, UserRole.SUPPORT_AGENT]),
        ]

        return AnyOf(*rules).check()

    async def can_cancel_ticket(self, subject: Subject, ticket: Ticket) -> PermissionResult:
        rules = [
            IsTicketCreatorRule(subject, ticket),
            IsTicketReporterRule(subject, ticket),
            HasAnyUserRoleRule(subject, required_roles=[UserRole.SUPPORT_MANAGER, UserRole.ADMIN, UserRole.SUPPORT_AGENT]),
        ]

        if ticket.project_id:
            member = await self.member_repo.find(ticket.project_id, subject.id)
            rules.append(IsProjectOwnerOrManagerRule(member))

        return AnyOf(*rules).check()

    async def can_resolve_ticket(self, subject: Subject, ticket: Ticket) -> PermissionResult:
        rules = [
            IsTicketAssigneeRule(subject, ticket),
            HasAnyUserRoleRule(subject, required_roles=[UserRole.SUPPORT_MANAGER, UserRole.SUPPORT_AGENT]), 
            ]

        if ticket.project_id:
            member = await self.member_repo.find(ticket.project_id, subject.id)
            rules.append(
                HasAnyMemberRoleRule(member, required_roles=[MemberRole.OWNER, MemberRole.MANAGER])
            )
        

        return AnyOf(*rules).check()
