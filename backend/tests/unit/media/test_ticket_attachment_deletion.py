from unittest.mock import AsyncMock, MagicMock, Mock
from uuid import uuid4

import pytest

from src.media.infra import handlers
from src.media.infra.queues import delete_queue
from src.shared.domain.exceptions import InvariantViolationError
from src.tickets.domain.events import TicketAttachmentDeletionRequested
from src.tickets.infra.repos import SqlTicketRepository


@pytest.fixture
def attachment_dependencies(monkeypatch):
    session = AsyncMock()
    session.scalar.return_value = None
    factory = MagicMock()
    factory.return_value.__aenter__.return_value = session
    storage = AsyncMock()
    monkeypatch.setattr(handlers, "session_factory", factory)
    monkeypatch.setattr(handlers, "get_storage", Mock(return_value=storage))
    return session, storage


@pytest.mark.parametrize("owner", ["ticket", "comment"])
async def test_delete_unused_attachment(attachment_dependencies, owner):
    _, storage = attachment_dependencies
    key = f"{owner}/{uuid4()}/{uuid4()}..pdf"
    await handlers.remove_unreferenced_file(key)
    storage.delete.assert_awaited_once_with(key)


async def test_keep_reattached_file(attachment_dependencies):
    session, storage = attachment_dependencies
    session.scalar.return_value = uuid4()
    await handlers.remove_unreferenced_file(f"ticket/{uuid4()}/image.png")
    storage.delete.assert_not_awaited()


@pytest.mark.parametrize(
    "key",
    [f"user/{uuid4()}/avatar", "ticket/invalid/file", f"comment/{uuid4()}/", "bad/key"],
)
async def test_invalid_key_never_reaches_storage(attachment_dependencies, key):
    session, storage = attachment_dependencies
    with pytest.raises(ValueError, match="Invalid ticket attachment key"):
        await handlers.remove_unreferenced_file(key)
    session.scalar.assert_not_awaited()
    storage.delete.assert_not_awaited()


async def test_storage_error_reaches_broker(attachment_dependencies):
    _, storage = attachment_dependencies
    storage.delete.side_effect = TimeoutError
    with pytest.raises(TimeoutError):
        await handlers.remove_unreferenced_file(f"ticket/{uuid4()}/file")


async def test_reject_key_of_another_owner():
    ticket_id = uuid4()
    session = AsyncMock()
    session.scalar.return_value = ticket_id
    session.execute.return_value = [(f"ticket/{uuid4()}/file", "ticket", ticket_id)]
    with pytest.raises(InvariantViolationError):
        await SqlTicketRepository(session).hard_delete(ticket_id)
    session.commit.assert_not_awaited()


async def test_collect_ticket_and_comment_keys():
    ticket_id, comment_id = uuid4(), uuid4()
    session = AsyncMock()
    session.scalar.return_value = ticket_id
    rows = [
        (f"ticket/{ticket_id}/file", "ticket", ticket_id),
        (f"comment/{comment_id}/image", "comment", comment_id),
    ]
    session.execute.side_effect = [rows] + [None] * 8
    keys = await SqlTicketRepository(session).hard_delete(ticket_id)
    assert keys == [row[0] for row in rows]
    assert delete_queue.name == TicketAttachmentDeletionRequested.event_type
