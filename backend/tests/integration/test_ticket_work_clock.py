from datetime import datetime, timedelta, timezone
from uuid import uuid4
from types import SimpleNamespace
from src.tickets.dependencies import get_ticket_or_404

import pytest

from src.tickets.domain.entities import Ticket
from src.tickets.domain.vo import TicketNumber
from src.tickets.infra.mappers import TicketMapper
from src.tickets.infra.repos import SqlTicketRepository
from src.tickets.mappers import map_ticket_to_response


@pytest.mark.asyncio
async def test_ticket_clock_roundtrip(session, monkeypatch):
    agent = uuid4()
    ticket = Ticket.create(number=TicketNumber(value="TMR-26-00000001"),
        reporter_id=uuid4(), created_by=agent, counterparty_id=uuid4(),
        description="Проверка сохранения", title="Таймер")
    now = datetime.now(timezone.utc)
    monkeypatch.setattr("src.tickets.domain.entities.ticket.current_datetime", lambda: now)
    ticket.submit_for_approval(agent)
    ticket.approve(agent)
    ticket.assign(agent, agent)
    ticket.start_progress(agent)
    session.add(TicketMapper.to_model(ticket))
    await session.flush()
    session.expunge_all()
    repo = SqlTicketRepository(session)
    running = await repo.read(ticket.id)
    assert running.working_since == now
    now += timedelta(minutes=17)
    running.pause("Перерыв", agent)
    await repo.update(running)
    await session.flush()
    session.expunge_all()
    paused = await repo.read(ticket.id)
    assert paused.working_since is None
    assert paused.work_by_assignee == {str(agent): 1020}
    result = map_ticket_to_response(paused).model_dump()
    assert result["work_seconds"] == 1020
    assert "work_by_assignee" not in result
    for staff in (False, True):
        subject = SimpleNamespace(has_any_role=lambda roles: staff)
        detail = await get_ticket_or_404(ticket.id, repo, subject)
        assert detail.work_breakdown == ({agent: 1020} if staff else None)
    await session.rollback()
