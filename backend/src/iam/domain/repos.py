from typing import Protocol, override

from collections.abc import Collection
from dataclasses import dataclass
from uuid import UUID

from src.shared.domain.repos import Repository
from src.shared.schemas import Page, Pagination

from ..domain.vo import UserRole
from .entities import Invitation, User
from .vo import Email, Username


@dataclass(frozen=True)
class UserFilters:
    roles: set[UserRole] | None = None
    counterparty_id: UUID | None = None


class UserRepository(Repository[User]):
    async def get_active_token_version(self, user_id: UUID) -> int | None: ...

    async def get_avatars(
        self, user_ids: Collection[UUID], counterparty_id: UUID | None
    ) -> dict[UUID, str]: ...

    async def set_avatar(self, user_id: UUID, avatar_url: str | None) -> User | None: ...

    @override
    async def paginate(
        self, pagination: Pagination, filters: UserFilters | None = None
    ) -> Page[User]: ...

    async def get_by_email(self, email: Email) -> User | None: ...

    async def get_by_username(self, username: Username) -> User | None: ...

    async def search(
        self,
        query: str | None = None,
        *,
        roles: Collection[UserRole] | None = None,
        active_only: bool = True,
        limit: int = 20,
    ) -> list[User]:
        """
        Поиск пользователей по ФИО, email или логину.
        Если переданы роли, пользователь должен иметь хотя бы одну из них.
        """


class TokenStore(Protocol):
    async def revoke(self, jti: UUID, user_id: UUID, exp: int, reason: str) -> bool: ...

    async def is_revoked(self, jti: UUID) -> bool: ...


class InvitationRepository(Repository[Invitation]):
    async def get_by_token(self, token: str) -> Invitation | None: ...

    async def get_active(self, email: Email, roles: set[UserRole]) -> Invitation | None: ...
