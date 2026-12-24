from faststream.rabbit import RabbitBroker, RabbitQueue

from src.tickets.domain.events import TicketAttachmentDeletionRequested

failed_queue = RabbitQueue(
    f"{TicketAttachmentDeletionRequested.event_type}.failed",
    durable=True,
)
delete_queue = RabbitQueue(
    TicketAttachmentDeletionRequested.event_type,
    durable=True,
    arguments={
        "x-dead-letter-exchange": "",
        "x-dead-letter-routing-key": failed_queue.name,
    },
)


async def declare_attachment_queues(broker: RabbitBroker) -> None:
    """Создать обе очереди до публикации и обработки заданий."""
    await broker.declare_queue(failed_queue)
    await broker.declare_queue(delete_queue)
