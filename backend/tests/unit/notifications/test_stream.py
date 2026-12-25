import asyncio
from http import HTTPStatus
from uuid import uuid4

import pytest
from fastapi import FastAPI
from sqlalchemy import text
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import AsyncAdaptedQueuePool

from src.core import database
from src.iam.dependencies import get_current_user, oauth2_scheme
from src.iam.infra.repos import SqlUserRepository
from src.iam.schemas import CurrentUser
from src.notifications.domain.entities import Notification
from src.notifications.domain.vo import NotificationType
from src.notifications.infra.repos import SqlNotificationRepository
from src.notifications.mappers import map_notification_to_response
from src.notifications.routers.notifications import router
from src.shared.dependencies import sse_manager
from src.shared.schemas import Page


@pytest.mark.asyncio
async def test_notification_stream_releases_connection_while_open(monkeypatch):
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=AsyncAdaptedQueuePool,
        pool_size=1,
        max_overflow=0,
    )
    monkeypatch.setattr(database, "sessionmaker", async_sessionmaker(engine))
    user = CurrentUser(id=uuid4(), email="user@example.com", roles=[])
    notification = Notification(
        user_id=user.id,
        type=NotificationType.TICKET_ASSIGNED,
        title="Unread notification",
        message="Test message",
    )

    async def get_by_user(self, user_id, pagination, unread_only):
        assert user_id == user.id
        assert unread_only
        await self.session.execute(text("SELECT 1"))
        return Page.create(
            [notification], total_items=1, page=pagination.page, size=pagination.size
        )

    monkeypatch.setattr(SqlNotificationRepository, "get_by_user", get_by_user)
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[oauth2_scheme] = lambda: "test-token"
    monkeypatch.setattr("src.notifications.routers.notifications.validate_token", lambda _: {"token_version": 0})
    version = 0

    async def active_version(self, user_id):
        assert user_id == user.id
        await self.session.execute(text("SELECT 1"))
        return version

    monkeypatch.setattr(SqlUserRepository, "get_active_token_version", active_version)
    incoming = asyncio.Queue()
    outgoing = asyncio.Queue()
    incoming.put_nowait({"type": "http.request"})
    stream = asyncio.create_task(app(
        {
            "type": "http",
            "asgi": {"version": "3.0", "spec_version": "2.4"},
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": "/notifications/stream",
            "query_string": b"",
            "headers": [],
        },
        incoming.get,
        outgoing.put,
    ))
    try:
        start = await asyncio.wait_for(outgoing.get(), timeout=2)
        assert start["status"] == HTTPStatus.OK
        initial = await asyncio.wait_for(outgoing.get(), timeout=2)
        assert b"Unread notification" in initial["body"]
        assert not stream.done()
        assert engine.pool.checkedout() == 0

        live_notification = map_notification_to_response(notification).model_copy(
            update={"title": "Live notification"},
        )
        await sse_manager.send_to_user(user.id, live_notification)
        live = await asyncio.wait_for(outgoing.get(), timeout=2)
        assert b"Live notification" in live["body"]
        assert engine.pool.checkedout() == 0
        version = 1
        await sse_manager.send_to_user(user.id, live_notification)
        end = await asyncio.wait_for(outgoing.get(), timeout=2)
        assert not end.get("more_body", False)
        assert not end.get("body")
        assert engine.pool.checkedout() == 0
    finally:
        incoming.put_nowait({"type": "http.disconnect"})
        try:
            await asyncio.wait_for(stream, timeout=2)
        finally:
            await engine.dispose()

    assert user.id not in sse_manager.local_queues
