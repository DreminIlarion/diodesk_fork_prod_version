from src.comments.access import require_ticket, require_visibility, is_customer
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from src.iam.domain.authz import Subject
from src.iam.schemas import CurrentUser
from src.shared.domain.events import EventPublisher
from src.shared.domain.exceptions import NotFoundError
from src.shared.schemas import Page, Pagination

from ..domain.entities import Comment, Ticket
from ..domain.repos import CommentRepository, ReactionRepository, TicketRepository
from src.activity_logs.recorder import ActivityLogRecorder
from src.shared.domain.repos import finalize
from ..domain.authz import TicketAuthZService
from ..domain.vo import CommentType, TicketStatus
from ..mappers import map_comment_to_response, map_comment_with_reactions_to_response
from ..schemas import CommentCreate, CommentEdit, CommentResponse, CommentWithReactionsResponse


class CommentService:
    def __init__(
            self,
            session: AsyncSession,
            ticket_repo: TicketRepository,
            comment_repo: CommentRepository,
            reaction_repo: ReactionRepository,
            event_publisher: EventPublisher,
            activity_log_recorder: ActivityLogRecorder | None = None,
    ) -> None:
        self.session = session
        self.ticket_repo = ticket_repo
        self.comment_repo = comment_repo
        self.reaction_repo = reaction_repo
        self.event_publisher = event_publisher
        self.activity_log_recorder = activity_log_recorder

    async def _save_message(self, ticket: Ticket, message: Comment, subject: CurrentUser, kind: CommentType) -> None:
        if (ticket.status == TicketStatus.WAITING and kind == CommentType.PUBLIC
                and TicketAuthZService.is_customer_author(subject, ticket)):
            ticket.start_progress(subject.id)
            await self.ticket_repo.update(ticket)
        await finalize(self.session, ticket, message, activity_recorder=self.activity_log_recorder,
                       event_publisher=self.event_publisher)

    @staticmethod
    def _prepare_comment(
            ticket: Ticket,
            current_subject: CurrentUser,
            text: str,
            comment_type: CommentType,
            parent_comment: Comment | None = None,
    ) -> tuple[Comment, Comment | None]:
        """
        Подготовка комментария к записи в хранилище.
        Возвращает кортеж из нового комментария и его родителя.
        """

        if parent_comment is None:
            comment = Comment.create(
                ticket_id=ticket.id,
                author_id=current_subject.id,
                text=text,
                comment_type=comment_type,
            )
            return comment, None

        # 3. Создание ответа на комментарий
        reply = parent_comment.create_reply(
            author_id=current_subject.id,
            text=text,
            comment_type=comment_type,
        )

        return reply, parent_comment

    async def add_comment(
            self, ticket_id: UUID, data: CommentCreate, current_subject: CurrentUser,
    ) -> CommentResponse:
        """Добавление комментария к тикету"""

        # 1. Получение тикета
        ticket = await self.ticket_repo.read(ticket_id)
        if ticket is None:
            raise NotFoundError(f"Ticket with ID {ticket_id} not found")
        require_ticket(current_subject, ticket)
        require_visibility(current_subject, data.type, current_subject.id)

        # 2. Создание и сохранение комментария
        comment, _ = self._prepare_comment(
            ticket=ticket,
            current_subject=current_subject,
            text=data.text,
            comment_type=data.type,
        )
        await self.comment_repo.create(comment)
        await self._save_message(ticket, comment, current_subject, data.type)

        return map_comment_to_response(comment)

    async def reply_to_comment(
            self,
            ticket_id: UUID,
            parent_comment_id: UUID,
            data: CommentCreate,
            current_subject: CurrentUser,
    ) -> CommentResponse:
        """Добавление ответа на комментарий"""

        # 1. Получение тикета
        ticket = await self.ticket_repo.read(ticket_id)
        if ticket is None:
            raise NotFoundError(f"Ticket with ID {ticket_id} not found")
        require_ticket(current_subject, ticket)
        require_visibility(current_subject, data.type, current_subject.id)

        # 2. Получение родительского комментария
        parent_comment = await self.comment_repo.read(parent_comment_id)
        if parent_comment is None:
            raise NotFoundError(f"Comment with ID {parent_comment_id} not found")

        # 3. Проверка на, что комментарий принадлежит тикету
        if parent_comment.ticket_id != ticket_id:
            raise NotFoundError("Comment does not belong to this ticket")

        # 4. Создание и сохранение ответа
        require_visibility(current_subject, parent_comment.type, parent_comment.author_id)
        reply, parent_comment = self._prepare_comment(
            ticket=ticket,
            current_subject=current_subject,
            text=data.text,
            comment_type=data.type,
            parent_comment=parent_comment,
        )
        await self.comment_repo.update(parent_comment)
        await self.comment_repo.create(reply)
        await self._save_message(ticket, reply, current_subject, data.type)

        return map_comment_to_response(reply)

    async def edit_comment(
            self, ticket_id: UUID, comment_id: UUID, data: CommentEdit, current_subject: CurrentUser
    ) -> CommentResponse:
        """Редактирование комментария"""

        # 1. Получение тикета и комментария
        ticket = await self.ticket_repo.read(ticket_id)
        if ticket is None:
            raise NotFoundError(f"Ticket with ID {ticket_id} not found")
        require_ticket(current_subject, ticket)

        comment = await self.comment_repo.read(comment_id)
        if comment is None:
            raise NotFoundError(f"Comment with ID {comment_id} not found")

        # 2. Проверка на, что комментарий принадлежит тикету
        if comment.ticket_id != ticket_id:
            raise NotFoundError("Comment does not belong to this ticket")

        require_visibility(current_subject, comment.type, comment.author_id)
        comment.edit(new_text=data.text, edited_by=current_subject.id)
        await self.comment_repo.update(comment)
        await self.session.commit()

        # 4. Публикация доменных событий
        for event in comment.collect_events():
            await self.event_publisher.publish(event)

        return map_comment_to_response(comment)

    async def delete_comment(
            self, ticket_id: UUID, comment_id: UUID, current_subject: CurrentUser,
    ) -> None:
        """Удаление комментария"""

        # 1. Получение тикета и комментария
        ticket = await self.ticket_repo.read(ticket_id)
        if ticket is None:
            raise NotFoundError(f"Ticket with ID {ticket_id} not found")
        require_ticket(current_subject, ticket)

        comment = await self.comment_repo.read(comment_id)
        if comment is None:
            raise NotFoundError(f"Comment with ID {comment_id} not found")

        # 2. Проверка на, что комментарий принадлежит тикету
        if comment.ticket_id != ticket_id:
            raise NotFoundError("Comment does not belong to this ticket")

        require_visibility(current_subject, comment.type, comment.author_id)
        # 3. Если выбранный комментарий - ответ, то уменьшение счётчика ответов у родителя
        parent_comment = None
        if comment.is_reply:
            parent_comment = await self.comment_repo.read(comment.parent_comment_id)
            if parent_comment is not None and not parent_comment.is_deleted:
                parent_comment.decrement_reply_count()

        # 3. Удаление и запись в историю
        comment.delete(deleted_by=current_subject.id)
        await self.comment_repo.update(comment)

        if parent_comment is not None:
            await self.comment_repo.update(parent_comment)

        await self.ticket_repo.update(ticket)
        await self.session.commit()

    async def get_comments(
            self,
            ticket_id: UUID,
            pagination: Pagination,
            current_subject: Subject,
            include_internal: bool = False,
    ) -> Page[CommentWithReactionsResponse]:
        """Получение комментариев к тикету с учётом прав"""

        # 1. Получение тикета
        ticket = await self.ticket_repo.read(ticket_id)
        if ticket is None:
            raise NotFoundError(f"Ticket with ID {ticket_id} not found")
        require_ticket(current_subject, ticket, include_internal)

        # 4. Получение комментариев + загрузка реакций
        page = await self.comment_repo.get_by_ticket(
            ticket_id=ticket_id,
            pagination=pagination,
            user_id=current_subject.id,
            include_notes=not is_customer(current_subject),
            include_internal=include_internal,
        )

        comment_ids = [comment.id for comment in page.items]
        stats = await self.reaction_repo.get_reaction_stats(comment_ids, current_subject.id)

        # 5. Маппинг реакций к комментарию
        def mapper(comment: Comment) -> CommentWithReactionsResponse:
            return map_comment_with_reactions_to_response(
                comment=comment,
                reaction_counts=stats.counts.get(comment.id, {}),
                user_reactions=list(stats.user_reactions.get(comment.id, set())),
            )

        return page.to_response(mapper)

    async def get_comment_replies(
            self,
            comment_id: UUID,
            pagination: Pagination,
            current_subject: Subject,
            include_internal: bool = False,
    ) -> Page[CommentWithReactionsResponse]:
        """Получение дерево ответов на комментарий"""

        # 1. Проверка существования и доступности родителя
        parent_comment = await self.comment_repo.read(comment_id)
        if parent_comment is None or parent_comment.is_deleted:
            raise NotFoundError(f"Comment with ID {comment_id} not found")

        ticket = await self.ticket_repo.read(parent_comment.ticket_id)
        if ticket is None:
            raise NotFoundError(f"Ticket with ID {comment_id} not found")
        require_ticket(current_subject, ticket, include_internal)
        require_visibility(current_subject, parent_comment.type, parent_comment.author_id)

        page = await self.comment_repo.get_replies(
            parent_comment_id=parent_comment.id,
            pagination=pagination,
            include_notes=not is_customer(current_subject),
            user_id=current_subject.id,
            include_internal=include_internal,
        )

        comment_ids = [comment.id for comment in page.items]
        stats = await self.reaction_repo.get_reaction_stats(comment_ids, current_subject.id)

        # 3. Маппинг реакций к комментарию
        def mapper(comment: Comment) -> CommentWithReactionsResponse:
            return map_comment_with_reactions_to_response(
                comment=comment,
                reaction_counts=stats.counts.get(comment.id, {}),
                user_reactions=list(stats.user_reactions.get(comment.id, set())),
            )

        return page.to_response(mapper)
