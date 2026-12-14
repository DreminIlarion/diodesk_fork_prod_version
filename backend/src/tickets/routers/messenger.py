from typing import Annotated, Literal, Self

from collections.abc import AsyncIterator
from dataclasses import dataclass
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict, Field, model_validator

from src.core.settings import settings
from src.iam.dependencies import AuthServiceDep, CurrentUserDep, UserRepoDep, oauth2_scheme
from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.entities import User
from src.iam.domain.exceptions import PermissionDeniedError, UnauthorizedError
from src.iam.domain.vo import UserRole
from src.shared.dependencies import SessionDep
from src.shared.domain.repos import get_or_raise_404
from src.shared.domain.vo import Priority

from ..dependencies import TicketAuthZServiceDep, TicketRepoDep
from ..domain.entities import Ticket
from ..domain.vo import TicketStatus
from ..infra.messenger import MessengerClient, MessengerUnavailableError
from ..mappers import map_ticket_to_response
from ..schemas import TicketResponse

router = APIRouter(prefix="/{ticket_id}/messenger", tags=["DIO Messenger"])


class TicketResource(TicketResponse):
    access: Literal["full"] = "full"
    participant_ids: list[UUID]


class LimitedTicketResource(BaseModel):
    access: Literal["limited"] = "limited"
    id: UUID
    number: str
    title: str
    status: TicketStatus
    priority: Priority
    participant_ids: list[UUID] = Field(default_factory=list, max_length=0)


class Employee(BaseModel):
    id: UUID
    name: str


class ChatState(BaseModel):
    enabled: bool
    restricted: bool = False
    actor_id: UUID | None = None
    url: str | None = None
    participants: list[Employee] = Field(default_factory=list)


class Destination(BaseModel):
    id: UUID
    name: str
    type: Literal["direct", "group"]
    peer_id: UUID | None


class ShareTicket(BaseModel):
    model_config = ConfigDict(extra="forbid")

    conversation_id: UUID | None = None
    peer_id: UUID | None = None
    client_message_id: UUID
    comment: str = Field(default="", max_length=10_000)

    @model_validator(mode="after")
    def check_destination(self) -> Self:
        if (self.conversation_id is None) == (self.peer_id is None):
            raise ValueError("Select one conversation or employee")
        return self


class CreateChat(BaseModel):
    model_config = ConfigDict(extra="forbid")

    participant_ids: set[UUID] = Field(max_length=100)


class ChatLink(BaseModel):
    url: str


@dataclass(frozen=True)
class TicketContext:
    ticket: Ticket
    actor_id: UUID
    staff: bool

    def suggested_ids(self) -> set[UUID]:
        participants = {self.actor_id, self.ticket.created_by, self.ticket.reporter_id}
        if self.ticket.assignee_id:
            participants.add(self.ticket.assignee_id)
        return participants


def is_employee(user: User) -> bool:
    return user.is_active and user.is_staff and user.counterparty_id is None


def employee(user: User) -> Employee:
    return Employee(id=user.id, name=str(user.full_name or user.username or user.email))


async def employees(ids: set[UUID], users: UserRepoDep) -> dict[UUID, Employee]:
    if not ids:
        return {}
    found = await users.get_by_ids(list(ids))
    return {user.id: employee(user) for user in found if is_employee(user)}


async def get_preview_context(
    ticket_id: UUID,
    current_user: CurrentUserDep,
    users: UserRepoDep,
    tickets: TicketRepoDep,
    permissions: TicketAuthZServiceDep,
) -> TicketContext:
    # Права и активность могли измениться после выдачи JWT.
    actor = await users.read(current_user.id)
    if actor is None or not actor.is_active:
        raise PermissionDeniedError
    staff = is_employee(actor)
    if not staff and (
        actor.counterparty_id is None or not actor.has_any_role(UserRole.customer_roles())
    ):
        raise PermissionDeniedError

    ticket = await get_or_raise_404(tickets.read, ticket_id, Ticket)
    subject = Subject(
        id=actor.id,
        type=SubjectType.USER,
        roles=list(actor.roles),
        email=actor.email,
        counterparty_id=actor.counterparty_id,
    )
    access = await permissions.can_access_ticket(subject, ticket, active_membership_only=True)
    if not access.allowed:
        raise PermissionDeniedError
    return TicketContext(ticket, actor.id, staff)


PreviewContextDep = Annotated[TicketContext, Depends(get_preview_context)]


def get_context(context: PreviewContextDep) -> TicketContext:
    if not context.staff:
        raise PermissionDeniedError
    return context


async def get_optional_messenger(
    token: Annotated[str, Depends(oauth2_scheme)],
) -> AsyncIterator[MessengerClient | None]:
    if not settings.messenger.enabled:
        yield None
        return
    async with httpx.AsyncClient(
        base_url=str(settings.messenger.api_url),
        timeout=httpx.Timeout(20, connect=3),
        trust_env=False,
    ) as client:
        yield MessengerClient(client, token)


ContextDep = Annotated[TicketContext, Depends(get_context)]
OptionalMessengerDep = Annotated[MessengerClient | None, Depends(get_optional_messenger)]


def get_messenger(messenger: OptionalMessengerDep) -> MessengerClient:
    if messenger is None:
        raise MessengerUnavailableError
    return messenger


MessengerDep = Annotated[MessengerClient, Depends(get_messenger)]


def chat_url(conversation_id: UUID, message_id: UUID | None = None) -> str:
    base = str(settings.messenger.web_url).rstrip("/")
    url = f"{base}/?conversation={conversation_id}"
    return f"{url}&message={message_id}" if message_id else url


@router.get("/preview", summary="Проверить доступ к карточке заявки и участникам")
async def preview(
    context: PreviewContextDep,
    users: UserRepoDep,
    participant_ids: Annotated[list[UUID] | None, Query(max_length=100)] = None,
) -> TicketResource | LimitedTicketResource:
    if not context.staff:
        ticket = context.ticket
        return LimitedTicketResource(
            id=ticket.id,
            number=ticket.number.value,
            title=ticket.title,
            status=ticket.status,
            priority=ticket.priority,
        )

    ids = context.suggested_ids() if participant_ids is None else set(participant_ids)
    eligible = await employees(ids | {context.actor_id}, users)
    return TicketResource(
        **map_ticket_to_response(context.ticket).model_dump(), participant_ids=sorted(eligible)
    )


@router.get("/staff", summary="Найти сотрудников для переписки")
async def staff(
    context: ContextDep, users: UserRepoDep, q: Annotated[str, Query(max_length=100)] = ""
) -> list[Employee]:
    found = await users.search(q.strip(), roles=UserRole.staff_roles())
    return [employee(u) for u in found if u.id != context.actor_id and is_employee(u)]


@router.get("/chat", summary="Получить чат или предложить его участников")
async def chat(
    context: ContextDep,
    users: UserRepoDep,
    session: SessionDep,
    messenger: OptionalMessengerDep,
) -> ChatState:
    if messenger is None:
        return ChatState(enabled=False)

    # Messenger может запросить preview обратно. Освобождаем соединение с БД до HTTP.
    await session.rollback()
    try:
        conversation_id = await messenger.linked_chat(context.ticket.id)
    except PermissionDeniedError:
        return ChatState(enabled=True, restricted=True)
    if conversation_id:
        return ChatState(enabled=True, url=chat_url(conversation_id))
    suggested = await employees(context.suggested_ids(), users)
    return ChatState(
        enabled=True, actor_id=context.actor_id, participants=list(suggested.values())
    )


@router.post("/chat", summary="Создать или открыть внутренний чат заявки")
async def create_chat(
    data: CreateChat,
    context: ContextDep,
    users: UserRepoDep,
    auth: AuthServiceDep,
    session: SessionDep,
    messenger: MessengerDep,
) -> ChatLink:
    selected = data.participant_ids - {context.actor_id}
    if set(await employees(selected, users)) != selected:
        raise PermissionDeniedError

    # Только создание чата требует второго удостоверения. Автором остаётся сотрудник.
    try:
        admin = await auth.authenticate(settings.admin.email, settings.admin.password)
    except UnauthorizedError, ValueError:
        raise MessengerUnavailableError from None
    await session.rollback()
    result = await messenger.create_chat(context.ticket.id, selected, admin.access_token)
    return ChatLink(url=chat_url(result.conversation_id))


@router.get(
    "/conversations",
    summary="Получить доступные внутренние чаты",
    dependencies=[Depends(get_context)],
)
async def conversations(
    messenger: MessengerDep, users: UserRepoDep, session: SessionDep
) -> list[Destination]:
    await session.rollback()
    chats = [c for c in await messenger.conversations() if not c.has_external_members]
    peers = await employees({c.peer_id for c in chats if c.peer_id}, users)
    result = []
    for item in chats:
        if item.type == "direct":
            if item.peer_id is None or item.peer_id not in peers:
                continue
            name = peers[item.peer_id].name
        else:
            name = item.title or "Групповой чат"
        result.append(Destination(id=item.id, name=name, type=item.type, peer_id=item.peer_id))
    return result


@router.post("/share", summary="Поделиться заявкой в DIO Messenger")
async def share(
    data: ShareTicket,
    context: ContextDep,
    users: UserRepoDep,
    session: SessionDep,
    messenger: MessengerDep,
) -> ChatLink:
    if data.peer_id:
        if data.peer_id == context.actor_id or not await employees({data.peer_id}, users):
            raise PermissionDeniedError
        await session.rollback()
        target = await messenger.direct(data.peer_id)
        if target.peer_id != data.peer_id or target.type != "direct":
            raise PermissionDeniedError
    elif data.conversation_id:
        await session.rollback()
        target = await messenger.conversation(data.conversation_id)
        if target.type == "direct" and (
            target.peer_id is None or not await employees({target.peer_id}, users)
        ):
            raise PermissionDeniedError
        await session.rollback()
    else:
        raise PermissionDeniedError
    if target.has_external_members:
        raise PermissionDeniedError

    message_id = await messenger.share(
        context.ticket.id, target.id, data.client_message_id, data.comment.strip()
    )
    return ChatLink(url=chat_url(target.id, message_id))
