from typing import override

from collections.abc import Collection
from uuid import UUID

from sqlalchemy import Select, cast, literal, or_, select, type_coerce, update
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, VARCHAR

from src.shared.infra.repos import ModelMapper, SqlAlchemyRepository
from src.shared.schemas import Page, Pagination
from src.shared.utils.time import current_datetime

from ..domain.entities import Invitation, User
from ..domain.repos import UserFilters
from ..domain.vo import Email, FullName, PasswordHash, Username, UserRole
from .models import InvitationOrm, UserOrm


class UserMapper(ModelMapper[User, UserOrm]):
    @staticmethod
    def to_entity(model: UserOrm) -> User:
        return User(
            id=model.id,
            created_at=model.created_at,
            updated_at=model.updated_at,
            email=Email(model.email),
            username=None if model.username is None else Username(model.username),
            full_name=None if model.full_name is None else FullName(model.full_name),
            avatar_url=model.avatar_url,
            counterparty_id=model.counterparty_id,
            roles=set(model.roles),
            password_hash=PasswordHash(model.password_hash),
            is_active=model.is_active,
            token_version=model.token_version,
        )

    @staticmethod
    def from_entity(entity: User) -> UserOrm:
        return UserOrm(
            id=entity.id,
            created_at=entity.created_at,
            updated_at=entity.updated_at,
            email=entity.email.value,
            username=None if entity.username is None else entity.username.value,
            full_name=None if entity.full_name is None else entity.full_name.value,
            avatar_url=entity.avatar_url,
            counterparty_id=entity.counterparty_id,
            roles=list(entity.roles),
            password_hash=entity.password_hash.get_hashed_value(),
            is_active=entity.is_active,
            token_version=entity.token_version,
        )


class SqlUserRepository(SqlAlchemyRepository[User, UserOrm]):
    model = UserOrm
    model_mapper = UserMapper

    async def get_active_token_version(self, user_id: UUID) -> int | None:
        return await self.session.scalar(
            select(UserOrm.token_version).where(UserOrm.id == user_id, UserOrm.is_active.is_(True))
        )

    async def get_avatars(
        self, user_ids: Collection[UUID], counterparty_id: UUID | None
    ) -> dict[UUID, str]:
        stmt = select(UserOrm.id, UserOrm.avatar_url).where(
            UserOrm.id.in_(user_ids), UserOrm.avatar_url.is_not(None)
        )
        if counterparty_id is not None:
            stmt = stmt.where(UserOrm.counterparty_id == counterparty_id)
        result = await self.session.execute(stmt)
        return {user_id: avatar for user_id, avatar in result if avatar}

    async def set_avatar(self, user_id: UUID, avatar_url: str | None) -> User | None:
        statement = (
            update(UserOrm)
            .where(UserOrm.id == user_id, UserOrm.is_active.is_(True))
            .values(avatar_url=avatar_url, updated_at=current_datetime())
            .returning(UserOrm)
            .execution_options(populate_existing=True)
        )
        model = await self.session.scalar(statement)
        return UserMapper.to_entity(model) if model else None

    def _apply_user_filters(
        self, stmt: Select[tuple[UserOrm]], filters: UserFilters
    ) -> Select[tuple[UserOrm]]:
        if filters.roles is not None and filters.roles:
            roles_as_strings: list[str] = [role.value for role in filters.roles]
            stmt = stmt.where(
                type_coerce(self.model.roles, JSONB).op("?|")(
                    cast(literal(roles_as_strings), ARRAY(VARCHAR))
                )
            )

        if filters.counterparty_id is not None:
            stmt = stmt.where(self.model.counterparty_id == filters.counterparty_id)

        return stmt

    @override
    async def paginate(
        self, pagination: Pagination, filters: UserFilters | None = None
    ) -> Page[User]:
        stmt = select(self.model)

        if filters:
            stmt = self._apply_user_filters(stmt, filters)

        return await self._paginate(stmt, pagination)

    async def get_by_email(self, email: Email) -> User | None:
        stmt = select(self.model).where(self.model.email == email.value)
        result = await self.session.execute(stmt)
        model = result.scalar_one_or_none()
        return None if model is None else self.model_mapper.to_entity(model)

    async def get_by_username(self, username: Username) -> User | None:
        stmt = select(self.model).where(self.model.username == username.value)
        result = await self.session.execute(stmt)
        model = result.scalar_one_or_none()
        return None if model is None else self.model_mapper.to_entity(model)

    async def search(
        self,
        query: str | None = None,
        *,
        roles: Collection[UserRole] | None = None,
        active_only: bool = True,
        limit: int = 20,
    ) -> list[User]:
        stmt = self._apply_user_filters(
            select(self.model),
            UserFilters(roles=set(roles) if roles else None),
        )

        if query:
            stmt = stmt.where(
                or_(
                    self.model.full_name.icontains(query, autoescape=True),
                    self.model.email.icontains(query, autoescape=True),
                    self.model.username.icontains(query, autoescape=True),
                )
            )

        if active_only:
            stmt = stmt.where(self.model.is_active.is_(True))

        stmt = stmt.order_by(self.model.full_name.asc().nulls_last()).limit(limit)
        models = (await self.session.execute(stmt)).scalars().all()

        return [self.model_mapper.to_entity(model) for model in models]

    async def get_customer_admins(self, counterparty_id: UUID) -> list[User]:
        stmt = select(self.model).where(
            self.model.counterparty_id == counterparty_id,
            type_coerce(self.model.roles, JSONB).op("?|")(
                cast(literal([UserRole.CUSTOMER_ADMIN.value]), ARRAY(VARCHAR))
            ),
        )
        result = await self.session.execute(stmt)
        models = result.scalars().all()
        return [self.model_mapper.to_entity(model) for model in models]


class InvitationMapper(ModelMapper[Invitation, InvitationOrm]):
    @staticmethod
    def to_entity(model: InvitationOrm) -> Invitation:
        return Invitation(
            id=model.id,
            created_at=model.created_at,
            updated_at=model.updated_at,
            email=Email(model.email),
            token=model.token,
            invited_by=model.invited_by,
            granted_roles=set(model.granted_roles),
            counterparty_id=model.counterparty_id,
            contact_person_id=model.contact_person_id,
            expires_at=model.expires_at,
            used_at=model.used_at,
            is_used=model.is_used,
        )

    @staticmethod
    def from_entity(entity: Invitation) -> InvitationOrm:
        return InvitationOrm(
            id=entity.id,
            created_at=entity.created_at,
            updated_at=entity.updated_at,
            email=entity.email.value,
            token=entity.token,
            invited_by=entity.invited_by,
            granted_roles=list(entity.granted_roles),
            counterparty_id=entity.counterparty_id,
            contact_person_id=entity.contact_person_id,
            expires_at=entity.expires_at,
            used_at=entity.used_at,
            is_used=entity.is_used,
        )


class SqlInvitationRepository(SqlAlchemyRepository[Invitation, InvitationOrm]):
    model = InvitationOrm
    model_mapper = InvitationMapper

    async def get_by_token(self, token: str) -> Invitation | None:
        stmt = select(self.model).where(self.model.token == token)
        result = await self.session.execute(stmt)
        model = result.scalar_one_or_none()
        return None if model is None else self.model_mapper.to_entity(model)

    async def get_active(self, email: Email, roles: set[UserRole]) -> Invitation | None:
        stmt = (
            select(self.model)
            .where(
                (self.model.email == email.value)
                & (self.model.granted_roles.contains(list(roles)))
                & (self.model.is_used.is_(False))
                & (self.model.expires_at > current_datetime())
            )
            .limit(1)
        )
        result = await self.session.execute(stmt)
        model = result.scalar_one_or_none()
        return None if model is None else self.model_mapper.to_entity(model)
