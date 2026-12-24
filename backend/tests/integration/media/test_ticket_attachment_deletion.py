import asyncio
import json
from http import HTTPStatus
from io import BytesIO
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest
from botocore.exceptions import ClientError
from faststream.rabbit.fastapi import RabbitRouter

from src.event_config import EVENT_TOPIC_MAP
from src.media.infra import handlers
from src.media.infra.queues import declare_attachment_queues, failed_queue
from src.tickets.domain.events import TicketAttachmentDeletionRequested


@pytest.mark.integration
async def test_attachment_delivery_and_dead_letter(rabbit_url, s3_storage, monkeypatch):
    session_factory = MagicMock()
    session_factory.return_value.__aenter__.return_value.scalar = AsyncMock(return_value=None)
    monkeypatch.setattr(handlers, "session_factory", session_factory)
    monkeypatch.setattr(handlers, "get_storage", lambda: s3_storage)

    router = RabbitRouter(rabbit_url)
    router.include_router(handlers.router)
    queue = EVENT_TOPIC_MAP[TicketAttachmentDeletionRequested]
    key = f"ticket/{uuid4()}/{uuid4()}.txt"
    await s3_storage.upload(BytesIO(b"test"), key, "text/plain")
    deleted = asyncio.Event()
    delete_object = s3_storage.delete

    async def delete_and_signal(storage_key: str) -> None:
        await delete_object(storage_key)
        deleted.set()

    monkeypatch.setattr(s3_storage, "delete", delete_and_signal)

    async with router.broker as broker:
        await declare_attachment_queues(broker)
        await broker.start()
        await broker.publish(
            TicketAttachmentDeletionRequested(storage_key=key), queue=queue, persist=True
        )
        await asyncio.wait_for(deleted.wait(), timeout=15)
        async with s3_storage.get_client() as client:
            with pytest.raises(ClientError) as exc:
                await client.head_object(Bucket=s3_storage.bucket_name, Key=key)
            assert exc.value.response["ResponseMetadata"]["HTTPStatusCode"] == HTTPStatus.NOT_FOUND

        # A storage failure must leave the original job available for recovery.
        monkeypatch.setattr(s3_storage, "delete", AsyncMock(side_effect=TimeoutError))
        failed_key = f"comment/{uuid4()}/{uuid4()}.txt"
        event = TicketAttachmentDeletionRequested(storage_key=failed_key)
        await broker.publish(event, queue=queue, persist=True)
        failed = await broker.declare_queue(failed_queue)
        async with asyncio.timeout(15), failed.iterator() as messages:
            message = await anext(messages)
            assert json.loads(message.body)["storage_key"] == failed_key
            await message.ack()
