from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.vo import UserRole
from src.tickets.domain.authz import TicketAuthZService


@pytest.mark.parametrize("role,own,same_company,allowed", [
    (UserRole.CUSTOMER, True, True, True),
    (UserRole.CUSTOMER, False, True, False),
    (UserRole.CUSTOMER, True, False, False),
    (UserRole.CUSTOMER_ADMIN, False, True, True),
    (UserRole.CUSTOMER_ADMIN, True, False, False),
])
async def test_project_membership_cannot_expand_customer_scope(role, own, same_company, allowed):
    viewer = Subject(id=uuid4(), type=SubjectType.USER, roles=[role], counterparty_id=uuid4())
    ticket = SimpleNamespace(
        reporter_id=viewer.id if own else uuid4(),
        counterparty_id=viewer.counterparty_id if same_company else uuid4(),
        created_by=viewer.id,
        project_id=uuid4(),
    )
    members = AsyncMock()
    auth = TicketAuthZService(members)
    assert (await auth.can_access_ticket(viewer, ticket)).allowed is allowed
    assert auth.can_edit_ticket(viewer, ticket).allowed is allowed
    members.find.assert_not_awaited()
