from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from src.tickets.domain.entities import Ticket
from src.tickets.domain.vo import TicketAction, TicketNumber


@pytest.mark.parametrize("stop", ["pause", "wait", "resolve", "archive", "cancel"])
def test_work_timer(monkeypatch, stop):
    agent, other = uuid4(), uuid4()
    ticket = Ticket.create(number=TicketNumber(value="WEB-26-00000145"),
        reporter_id=uuid4(), created_by=agent, counterparty_id=uuid4(),
        description="Проверка таймера", title="Таймер")
    now = datetime(2026, 12, 1, tzinfo=timezone.utc)
    monkeypatch.setattr("src.tickets.domain.entities.ticket.current_datetime", lambda: now)
    ticket.submit_for_approval(agent)
    ticket.approve(agent)
    ticket.assign(agent, agent)
    assert ticket.working_since is None
    ticket.start_progress(agent)
    first = now
    now += timedelta(minutes=25)
    ticket.assign(other, agent)
    now += timedelta(minutes=5)
    ticket.pause("Перерыв", other)
    now += timedelta(hours=5)
    ticket.start_progress(other)
    assert ticket.first_worked_at == first
    now += timedelta(minutes=10)
    if stop == "pause":
        ticket.pause("Пауза", other)
    elif stop == "wait":
        ticket._perform(TicketAction.WAIT, other)
    else:
        getattr(ticket, stop)(other)
    assert ticket.working_since is None
    assert ticket.work_seconds == 2400
    assert ticket.work_by_assignee == {str(agent): 1500, str(other): 900}
