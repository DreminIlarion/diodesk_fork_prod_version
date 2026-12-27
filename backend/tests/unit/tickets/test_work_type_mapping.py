from uuid import uuid4

import pytest

from src.tickets.domain.entities import Ticket
from src.tickets.domain.vo import TicketNumber
from src.tickets.infra.mappers import TicketMapper


@pytest.mark.parametrize("work_type", [None, "Сопровождение"])
def test_ticket_work_type_round_trip(work_type):
    ticket = Ticket.create(
        number=TicketNumber("DEMOLOG-26-00000001"),
        reporter_id=uuid4(),
        created_by=uuid4(),
        title="Проверка вида работ",
        description="Проверка чтения после сохранения",
        work_type=work_type,
    )
    row = TicketMapper.to_model(ticket)
    assert row.work_type == work_type
    assert TicketMapper.from_model(row).work_type == work_type
