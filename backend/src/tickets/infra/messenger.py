from typing import Any, Literal

from uuid import UUID

import httpx
from fastapi import status
from pydantic import BaseModel, Field, TypeAdapter, ValidationError

from src.iam.domain.exceptions import PermissionDeniedError, UnauthorizedError
from src.shared.domain.exceptions import AppError


class MessengerUnavailableError(AppError):
    status_code = status.HTTP_502_BAD_GATEWAY
    error_code = "MESSENGER_UNAVAILABLE"
    public_message = "DIO Messenger недоступен. Попробуйте ещё раз."


class Conversation(BaseModel):
    id: UUID
    type: Literal["direct", "group"]
    title: str | None
    peer_id: UUID | None = Field(None, alias="peerId")
    has_external_members: bool = Field(alias="hasExternalMembers")


class ConversationLink(BaseModel):
    conversation_id: UUID | None = Field(alias="conversationId")


class CreatedConversation(BaseModel):
    conversation_id: UUID = Field(alias="conversationId")
    created: bool


class Message(BaseModel):
    id: UUID


def ticket_reference(ticket_id: UUID) -> dict[str, str]:
    return {"provider": "dio-desk", "resourceType": "ticket", "resourceId": str(ticket_id)}


class MessengerClient:
    def __init__(self, client: httpx.AsyncClient, token: str) -> None:
        self.client = client
        self.token = token

    async def _request[T](
        self,
        path: str,
        schema: type[T],
        body: dict[str, Any] | None = None,
        *,
        service_token: str | None = None,
    ) -> T:
        headers = {"Authorization": f"Bearer {service_token or self.token}"}
        if service_token:
            headers["X-Desk-User-Token"] = self.token

        try:
            response = await self.client.request(
                "POST" if body is not None else "GET", path, headers=headers, json=body
            )
            if response.status_code == status.HTTP_401_UNAUTHORIZED and not service_token:
                raise UnauthorizedError
            if response.status_code == status.HTTP_403_FORBIDDEN:
                raise PermissionDeniedError
            response.raise_for_status()
            return TypeAdapter(schema).validate_json(response.content)
        except httpx.HTTPError, ValidationError:
            raise MessengerUnavailableError from None

    async def conversations(self) -> list[Conversation]:
        return await self._request("/v1/conversations", list[Conversation])

    async def conversation(self, conversation_id: UUID) -> Conversation:
        return await self._request(f"/v1/conversations/{conversation_id}", Conversation)

    async def direct(self, peer_id: UUID) -> Conversation:
        return await self._request(
            "/v1/conversations/direct", Conversation, {"peerId": str(peer_id)}
        )

    async def linked_chat(self, ticket_id: UUID) -> UUID | None:
        link = await self._request(
            f"/v1/resources/tickets/{ticket_id}/conversation", ConversationLink
        )
        return link.conversation_id

    async def create_chat(
        self, ticket_id: UUID, participant_ids: set[UUID], service_token: str
    ) -> CreatedConversation:
        return await self._request(
            "/v1/service/conversations/from-resource",
            CreatedConversation,
            {
                "resource": ticket_reference(ticket_id),
                "participantIds": sorted(map(str, participant_ids)),
            },
            service_token=service_token,
        )

    async def share(
        self, ticket_id: UUID, conversation_id: UUID, client_message_id: UUID, comment: str
    ) -> UUID:
        blocks = [{"type": "text", "text": comment}] if comment else []
        blocks.append({"type": "resource", **ticket_reference(ticket_id)})
        message = await self._request(
            f"/v1/conversations/{conversation_id}/share-ticket",
            Message,
            {"clientMessageId": str(client_message_id), "blocks": blocks},
        )
        return message.id
