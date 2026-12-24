import asyncio
from datetime import UTC, datetime
from http import HTTPStatus
from io import BytesIO
from operator import itemgetter
from unittest.mock import AsyncMock
from uuid import UUID, uuid4

import pytest
from alembic import command
from alembic.config import Config
from ddf.application.outbox import OutboxConfig, OutboxProcessor
from ddf.infra.outbox.sqlalchemy import SqlAlchemyOutboxStore
from ddf.infra.outbox.sqlalchemy.models import OutboxMessageOrm
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from faststream.rabbit.fastapi import RabbitRouter
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from src.activity_logs.infra.models import ActivityLogOrm
from src.comments.domain.vo import AggregateType, CommentVisibility
from src.comments.infra.models import CommentOrm, ReactionOrm
from src.core.database import get_db
from src.core.settings import BASE_DIR, PostgresSettings, settings
from src.feedbacks.infra.models import FeedbackOrm
from src.iam.dependencies import get_current_subject
from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.vo import UserRole
from src.media.infra import handlers
from src.media.infra.models import AttachmentOrm
from src.media.infra.queues import declare_attachment_queues
from src.notifications.domain.vo import NotificationType
from src.notifications.infra.models import NotificationOrm
from src.shared import relay
from src.shared.dependencies import get_event_publisher
from src.shared.domain.exceptions import AppError
from src.shared.domain.vo import Priority
from src.tasks.domain.vo import TaskStatus
from src.tasks.infra.models import TaskOrm, TaskSequence
from src.tickets.domain.vo import TicketType
from src.tickets.infra.models import TicketOrm
from src.tickets.router import router

pytestmark = pytest.mark.integration


@pytest.fixture
def migrated_url(postgres_container, monkeypatch):
    # Use a separate database so metadata.create_all in other tests cannot mask migration gaps.
    name = f"tickets_{uuid4().hex}"
    result = postgres_container.exec(["createdb", "-U", postgres_container.username, name])
    assert result.exit_code == 0
    url = make_url(postgres_container.get_connection_url()).set(database=name)
    pg = PostgresSettings(
        host=url.host, port=url.port, user=url.username, password=url.password, db=name
    )
    with monkeypatch.context() as patch:
        patch.setattr(settings, "postgres", pg)
        command.upgrade(Config(str(BASE_DIR / "alembic.ini")), "head")
    return url


@pytest.fixture
async def sessions(migrated_url):
    engine = create_async_engine(migrated_url)
    try:
        yield async_sessionmaker(engine, expire_on_commit=False, autoflush=False)
    finally:
        await engine.dispose()


@pytest.fixture
async def client(sessions):
    app = FastAPI()
    app.include_router(router, prefix="/api/v1")

    async def db():
        async with sessions() as session:
            yield session

    @app.exception_handler(AppError)
    def error(_request, exc):
        return JSONResponse({"code": exc.error_code}, status_code=exc.status_code)

    actor_id = uuid4()

    def subject():
        return Subject(
            id=actor_id, type=SubjectType.USER, roles=[UserRole(client.headers["role"])]
        )

    app.dependency_overrides[get_db] = db
    publisher = AsyncMock()
    app.dependency_overrides[get_event_publisher] = lambda: publisher
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        assert (
            await client.delete(f"/api/v1/tickets/{uuid4()}/permanent")
        ).status_code == HTTPStatus.UNAUTHORIZED
        app.dependency_overrides[get_current_subject] = subject
        client.headers["role"] = UserRole.ADMIN.value
        yield client


async def create(client):
    response = await client.post(
        "/api/v1/tickets",
        json={
            "title": "Test ticket",
            "description": "Test description",
            "reporter_id": str(uuid4()),
            "type": TicketType.SERVICE_REQUEST.value,
        },
    )
    assert response.status_code == HTTPStatus.CREATED, response.text
    return response.json()


async def test_roles_archive_and_numbering(client, sessions):
    first, second, third = await asyncio.gather(*(create(client) for _ in range(3)))
    assert {int(t["number"][-8:]) for t in (first, second, third)} == {1, 2, 3}
    first, second, third = sorted((first, second, third), key=itemgetter("number"))
    path = f"/api/v1/tickets/{second['id']}"
    for role in UserRole:
        if role not in {UserRole.ADMIN, UserRole.SUPPORT_AGENT}:
            client.headers["role"] = role.value
            assert (await client.delete(path + "/permanent")).status_code == HTTPStatus.FORBIDDEN
    client.headers["role"] = UserRole.SUPPORT_AGENT.value
    archived = await client.delete(path)
    assert archived.status_code == HTTPStatus.OK
    assert archived.json()["is_archived"]
    result = await client.delete(path + "/permanent")
    assert result.status_code == HTTPStatus.NO_CONTENT
    assert not result.content
    assert (await client.delete(path + "/permanent")).status_code == HTTPStatus.NOT_FOUND
    assert (await create(client))["number"].endswith("-00000004")
    assert (
        await client.delete("/api/v1/tickets/invalid/permanent")
    ).status_code == HTTPStatus.UNPROCESSABLE_ENTITY
    target = f"/api/v1/tickets/{third['id']}/permanent"
    responses = await asyncio.gather(client.delete(target), client.delete(target))
    assert sorted(r.status_code for r in responses) == [
        HTTPStatus.NO_CONTENT,
        HTTPStatus.NOT_FOUND,
    ]
    async with sessions() as session:
        assert await session.get(TicketOrm, UUID(second["id"])) is None
        assert await session.get(TicketOrm, UUID(first["id"])) is not None


async def test_delete_with_attachments(client, sessions, rabbit_url, s3_storage, monkeypatch):
    ticket_id = UUID((await create(client))["id"])
    path = f"/api/v1/tickets/{ticket_id}/permanent"
    actor, parent, reply, task_id = (uuid4() for _ in range(4))
    keys = [f"ticket/{ticket_id}/{uuid4()}.txt", f"comment/{reply}/{uuid4()}.txt"]
    async with sessions() as session:
        session.add(
            CommentOrm(
                id=parent,
                ticket_id=ticket_id,
                author_id=actor,
                text="Parent",
                visibility=CommentVisibility.PUBLIC,
            )
        )
        await session.flush()
        session.add(
            CommentOrm(
                id=reply,
                ticket_id=ticket_id,
                author_id=actor,
                text="Reply",
                parent_comment_id=parent,
                aggregate_id=ticket_id,
                aggregate_type=AggregateType.TICKET,
                visibility=CommentVisibility.NOTE,
            )
        )
        await session.flush()
        session.add_all([
            ReactionOrm(comment_id=reply, author_id=actor, emoji="like"),
            FeedbackOrm(ticket_id=ticket_id, author_id=actor, rating=5),
            TaskOrm(
                id=task_id,
                number="TASK-1",
                title="Task",
                created_by=actor,
                tags=[],
                status=TaskStatus.TODO,
                priority=Priority.MEDIUM,
                ticket_id=ticket_id,
            ),
            TaskSequence(ticket_id=ticket_id, last_number=1),
            NotificationOrm(
                user_id=actor,
                title="Test",
                message="Test",
                read=False,
                notification_type=NotificationType.TICKET_CREATED,
                data={"ticket_id": str(ticket_id)},
            ),
        ])
        for key in keys:
            owner, uid, filename = key.split("/")
            await s3_storage.upload(BytesIO(b"test"), key, "text/plain")
            session.add(
                AttachmentOrm(
                    storage_key=key,
                    owner_type=owner,
                    owner_id=UUID(uid),
                    original_filename=filename,
                    size_bytes=4,
                    mime_type="text/plain",
                    uploaded_at=datetime.now(UTC),
                    uploaded_by=actor,
                    is_public=False,
                )
            )
        await session.commit()
        assert await session.scalar(select(func.count()).select_from(ActivityLogOrm))

    with monkeypatch.context() as patch:
        patch.setattr(
            SqlAlchemyOutboxStore, "save_all", AsyncMock(side_effect=RuntimeError("fail"))
        )
        with pytest.raises(RuntimeError, match="fail"):
            await client.delete(path)
    async with sessions() as session:
        assert await session.get(TicketOrm, ticket_id)
        assert await session.scalar(select(func.count()).select_from(AttachmentOrm)) == len(keys)
        assert not await session.scalar(select(func.count()).select_from(OutboxMessageOrm))

    assert (await client.delete(path)).status_code == HTTPStatus.NO_CONTENT
    async with sessions() as session:
        for model in (
            TicketOrm,
            CommentOrm,
            ReactionOrm,
            AttachmentOrm,
            FeedbackOrm,
            TaskSequence,
            ActivityLogOrm,
            NotificationOrm,
        ):
            assert await session.scalar(select(func.count()).select_from(model)) == 0, model
        assert (await session.get(TaskOrm, task_id)).ticket_id is None
        rows = (await session.scalars(select(OutboxMessageOrm))).all()
        assert {row.payload["storage_key"] for row in rows} == set(keys)

    rabbit = RabbitRouter(rabbit_url)
    rabbit.include_router(handlers.router)
    monkeypatch.setattr(handlers, "session_factory", sessions)
    monkeypatch.setattr(handlers, "get_storage", lambda: s3_storage)
    monkeypatch.setattr(relay, "broker", rabbit.broker)
    async with rabbit.broker as broker:
        await declare_attachment_queues(broker)
        await broker.start()
        async with sessions() as session:
            processor = OutboxProcessor(
                uow=session,
                outbox_store=SqlAlchemyOutboxStore(session),
                publisher=relay.publish_events,
                config=OutboxConfig(),
            )
            assert await processor.process() == len(keys)
            assert await session.scalar(select(func.count(OutboxMessageOrm.processed_at))) == len(
                keys
            )
        async with asyncio.timeout(15), s3_storage.get_client() as storage:
            for key in keys:
                await storage.get_waiter("object_not_exists").wait(
                    Bucket=s3_storage.bucket_name, Key=key, WaiterConfig={"Delay": 1}
                )
