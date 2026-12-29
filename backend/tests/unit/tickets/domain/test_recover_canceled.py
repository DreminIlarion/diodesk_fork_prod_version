import pytest
from uuid import uuid4

from src.tickets.domain.entities import Ticket
from src.tickets.domain.vo import TicketNumber, TicketStatus


@pytest.mark.parametrize("target", [TicketStatus.OPEN, TicketStatus.PENDING_APPROVAL])
def test_reopen_after_accidental_cancellation(target):
    agent = uuid4()
    ticket = Ticket.create(
        number=TicketNumber(value="WEB-26-00000145"),
        reporter_id=uuid4(),
        created_by=agent,
        counterparty_id=uuid4(),
        description="Проверка переоткрытия",
        title="Тест восстановления заявки",
    )
    ticket.cancel(agent)
    assert ticket.status == TicketStatus.CANCELED
    ticket.reopen(agent)
    assert ticket.status == TicketStatus.REOPENED

    if target == TicketStatus.OPEN:
        ticket.approve(agent)
    else:
        ticket.submit_for_approval(agent)
    assert ticket.status == target
