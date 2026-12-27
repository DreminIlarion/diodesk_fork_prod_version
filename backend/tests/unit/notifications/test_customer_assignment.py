from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.notifications.infra.handlers import on_ticket_assigned
from src.tickets.domain.events import TicketAssigned


@pytest.mark.asyncio
@pytest.mark.parametrize("already_targeted", [True, False])
async def test_ticket_assignment_reaches_reporter_once_in_company_scope(already_targeted):
    customer, company, agent = uuid4(), uuid4(), uuid4()
    event = TicketAssigned(ticket_id=uuid4(), number="TEST-001", title="Test",
                           assigned_by=uuid4(), assignee_id=agent)
    service, resolver = AsyncMock(), AsyncMock()
    service.session.get.return_value = SimpleNamespace(
        reporter_id=customer, counterparty_id=company, deleted_at=None
    )
    resolver.get_targets.return_value = [agent, customer] if already_targeted else [agent]
    await on_ticket_assigned(event, resolver, service)
    calls = [call.args for call in service.notify.await_args_list]
    assert len(calls) == 2
    assert {(notice.user_id, scope) for notice, scope in calls} == {(customer, company), (agent, company)}
