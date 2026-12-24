from uuid import UUID

from faststream import AckPolicy
from faststream.rabbit import RabbitRouter
from sqlalchemy import select

from src.core.database import session_factory
from src.media.dependencies import get_storage
from src.tickets.domain.events import TicketAttachmentDeletionRequested

from .models import AttachmentOrm
from .queues import delete_queue

router = RabbitRouter()


@router.subscriber(queue=delete_queue, ack_policy=AckPolicy.REJECT_ON_ERROR)
async def delete_ticket_attachment(event: TicketAttachmentDeletionRequested) -> None:
    await remove_unreferenced_file(event.storage_key)


async def remove_unreferenced_file(key: str) -> None:
    """Удалить объект S3, если после удаления заявки ключ остался свободным."""
    try:
        owner_type, owner_id, filename = key.split("/")
        parsed_id = UUID(owner_id)
    except ValueError as exc:
        raise ValueError("Invalid ticket attachment key") from exc
    if (
        owner_type not in {"ticket", "comment"}
        or str(parsed_id) != owner_id
        or filename in {"", ".", ".."}
    ):
        raise ValueError("Invalid ticket attachment key")

    # За время ожидания в очереди ключ мог быть привязан к другому вложению.
    async with session_factory() as session:
        attachment_id = await session.scalar(
            select(AttachmentOrm.id).where(AttachmentOrm.storage_key == key)
        )

    if attachment_id is None:
        await get_storage().delete(key)
