from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.vo import UserRole as Role
from src.tickets.domain.authz import TicketAuthZService
from src.tickets.domain.vo import TicketStatus

pytestmark = pytest.mark.asyncio
SUPPORT = (Role.ADMIN, Role.SUPPORT_MANAGER, Role.SUPPORT_AGENT)
CUSTOMERS = (Role.CUSTOMER, Role.CUSTOMER_ADMIN)


def user(role):
    return Subject(id=uuid4(), type=SubjectType.USER, roles=[role], counterparty_id=uuid4())


@pytest.fixture
def auth():
    return TicketAuthZService(AsyncMock())


@pytest.fixture
def ticket():
    return SimpleNamespace(
        id=uuid4(), project_id=None, reporter_id=uuid4(), created_by=uuid4(),
        counterparty_id=uuid4(), assignee_id=None, status=TicketStatus.NEW,
    )


@pytest.mark.parametrize("role", SUPPORT)
async def test_staff_ticket_actions(auth, ticket, role):
    actor = user(role)
    assert (await auth.can_create_ticket(actor, ticket.counterparty_id)).allowed
    assert (await auth.can_access_ticket(actor, ticket)).allowed
    assert (await auth.can_archive_ticket(actor, ticket)).allowed
    assert auth.can_reject_ticket(actor, ticket).allowed


@pytest.mark.parametrize("role", CUSTOMERS)
@pytest.mark.parametrize("same_company", [True, False])
async def test_customer_creation_scope(auth, ticket, role, same_company):
    actor = user(role)
    company = actor.counterparty_id if same_company else ticket.counterparty_id
    result = await auth.can_create_ticket(actor, company)
    assert result.allowed is same_company


@pytest.mark.parametrize("role", CUSTOMERS)
@pytest.mark.parametrize("own", [True, False])
@pytest.mark.parametrize("same_company", [True, False])
async def test_customer_access_without_project(auth, ticket, role, own, same_company):
    actor = user(role)
    if same_company:
        ticket.counterparty_id = actor.counterparty_id
    if own:
        ticket.reporter_id = actor.id
    expected = same_company and (own or role == Role.CUSTOMER_ADMIN)
    assert (await auth.can_access_ticket(actor, ticket)).allowed is expected
    assert auth.can_edit_ticket(actor, ticket).allowed is expected
    assert not (await auth.can_archive_ticket(actor, ticket)).allowed
    assert not auth.can_reject_ticket(actor, ticket).allowed


@pytest.mark.parametrize("role", SUPPORT + CUSTOMERS)
@pytest.mark.parametrize("target", [Role.SUPPORT_AGENT, Role.CUSTOMER, Role.CUSTOMER_ADMIN])
@pytest.mark.parametrize("assigned", [True, False])
async def test_assignment_requires_support_on_both_sides(auth, ticket, role, target, assigned):
    if assigned:
        ticket.assignee_id = uuid4()
    permission = await auth.can_assign_ticket(user(role), ticket, user(target))
    assert permission.allowed is (role in SUPPORT and target == Role.SUPPORT_AGENT)


@pytest.mark.parametrize("role", CUSTOMERS)
@pytest.mark.parametrize("status", list(TicketStatus))
async def test_author_can_decline_proposed_resolution_only(auth, ticket, role, status):
    actor = user(role)
    ticket.reporter_id = actor.id
    ticket.counterparty_id = actor.counterparty_id
    ticket.status = status
    result = await auth.can_reopen_ticket(actor, ticket)
    assert result.allowed is (status == TicketStatus.RESOLVED)
