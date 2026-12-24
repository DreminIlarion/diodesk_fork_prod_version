import asyncio
import logging
from collections.abc import AsyncIterator, Sequence
from contextlib import asynccontextmanager

from ddf.application.outbox import OutboxConfig, OutboxProcessor
from ddf.domain.events import Event
from ddf.infra.outbox.sqlalchemy import (
    PostgresOutboxListener,
    SqlAlchemyOutboxStore,
    run_postgres_notify_worker,
)
from ddf.infra.outbox.worker import OutboxWorkerConfig

from src.core.broker import broker
from src.core.database import engine, session_factory
from src.event_config import EVENT_TOPIC_MAP, OUTBOX_CHANNEL
from src.media.infra.queues import declare_attachment_queues

logger = logging.getLogger(__name__)


async def publish_events(events: Sequence[Event]) -> None:
    for event in events:
        queue = EVENT_TOPIC_MAP[type(event)]
        await broker.publish(event, queue=queue, persist=True)


async def run_outbox_relay() -> None:

    @asynccontextmanager
    async def _processor_factory() -> AsyncIterator[OutboxProcessor]:
        async with session_factory() as session:
            yield OutboxProcessor(
                uow=session,
                outbox_store=SqlAlchemyOutboxStore(session),
                publisher=publish_events,
                config=OutboxConfig(),
            )

    logger.info("Outbox relay started")

    try:
        await run_postgres_notify_worker(
            _processor_factory,
            PostgresOutboxListener(engine, channel=OUTBOX_CHANNEL),
            OutboxWorkerConfig(),
        )
    finally:
        logger.info("Outbox relay shutdown")
        await engine.dispose()


async def main() -> None:
    async with broker:
        await declare_attachment_queues(broker)
        await run_outbox_relay()


if __name__ == "__main__":
    asyncio.run(main())
