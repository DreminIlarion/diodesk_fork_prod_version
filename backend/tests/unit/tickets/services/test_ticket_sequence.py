from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.vo import UserRole
from src.tickets.domain.authz import TicketAuthZService
from src.tickets.domain.entities import Ticket
from src.tickets.domain.vo import TicketNumber, TicketType
from src.tickets.schemas import TicketCreate
from src.tickets.services import TicketService


@pytest.mark.parametrize("deleted_index", [1, 2], ids=["middle", "last"])
async def test_create_after_hard_delete_keeps_numbering(fake_ticket_repo, deleted_index):
    service = TicketService(
        uow=AsyncMock(),
        ticket_repo=fake_ticket_repo,
        project_repo=AsyncMock(),
        user_repo=AsyncMock(),
        counterparty_repo=AsyncMock(),
        ticket_authz_service=TicketAuthZService(AsyncMock()),
        activity_log_recorder=AsyncMock(),
        event_publisher=AsyncMock(),
        outbox=AsyncMock(),
    )
    admin = Subject(id=uuid4(), type=SubjectType.USER, roles=[UserRole.ADMIN])
    data = TicketCreate(
        reporter_id=admin.id,
        title="Sequence test",
        description="Check numbering after deletion",
        type=TicketType.SERVICE_REQUEST,
    )

    tickets = [await service.create(data, admin) for _ in range(3)]
    await service.hard_delete(tickets[deleted_index].id, admin)
    next_ticket = await service.create(data, admin)

    assert await fake_ticket_repo.read(tickets[deleted_index].id) is None
    assert TicketNumber(next_ticket.number).sequence == "00000004"


async def test_sequence_continues_from_existing_numbers_per_prefix(fake_ticket_repo):
    actor = uuid4()
    for number in ("PRJ-25-00000009", "PRJ-26-00000003"):
        await fake_ticket_repo.create(
            Ticket.create(
                number=TicketNumber(number),
                reporter_id=actor,
                created_by=actor,
                title="Existing ticket",
                description="Previously issued number",
            )
        )

    assert await fake_ticket_repo.get_next_sequence("PRJ") == 10
    assert await fake_ticket_repo.get_next_sequence("INT") == 1
