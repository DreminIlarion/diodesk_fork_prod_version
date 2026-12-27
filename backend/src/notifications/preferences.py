from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert

from ..crm.infra.models import CounterpartyOrm
from ..iam.dependencies import CurrentUserDep
from ..iam.domain.constants import SUPPORT_TEAM
from ..shared.dependencies import SessionDep
from ..shared.utils.time import current_datetime
from .domain.vo import ChannelType, NotificationType
from .infra.models import UserPreferenceOrm as Preference

router = APIRouter()
EVENTS = tuple(event for event in NotificationType if event != NotificationType.SYSTEM)


class Rules(BaseModel):
    model_config = ConfigDict(extra="forbid")
    channels: dict[NotificationType, set[ChannelType]]


async def check_scope(session, user, company):
    if company is None:
        return
    if not SUPPORT_TEAM.intersection(user.roles):
        raise HTTPException(403, "Настройки по контрагентам доступны поддержке")
    if not await session.scalar(select(CounterpartyOrm.id).where(
        CounterpartyOrm.id == company, CounterpartyOrm.deleted_at.is_(None)
    )):
        raise HTTPException(404, "Контрагент не найден")


@router.get("/preferences")
async def preferences(session: SessionDep, user: CurrentUserDep, counterparty_id: UUID | None = None):
    await check_scope(session, user, counterparty_id)
    rows = (await session.scalars(select(Preference).where(
        Preference.user_id == user.id,
        Preference.notification_type.in_(EVENTS),
        (Preference.counterparty_id.is_(None) | (Preference.counterparty_id == counterparty_id)),
    ))).all()
    settings = {kind: [ChannelType.IN_APP] for kind in EVENTS}
    for row in rows:
        if row.counterparty_id is None:
            settings[row.notification_type] = row.enabled_channels
    overrides = {row.notification_type: row.enabled_channels for row in rows if row.counterparty_id}
    return {"channels": settings | overrides, "inherited": bool(counterparty_id and not overrides)}


@router.put("/preferences")
async def save_preferences(data: Rules, session: SessionDep, user: CurrentUserDep,
                           counterparty_id: UUID | None = None):
    await check_scope(session, user, counterparty_id)
    if set(data.channels) != set(EVENTS):
        raise HTTPException(422, "Укажите все типы событий")
    now = current_datetime()
    stmt = insert(Preference).values([
        dict(id=uuid4(), user_id=user.id, notification_type=kind, counterparty_id=counterparty_id,
             enabled_channels=sorted(data.channels[kind]), created_at=now, updated_at=now)
        for kind in EVENTS
    ])
    await session.execute(stmt.on_conflict_do_update(
        constraint="uq_pref_scope", set_={"enabled_channels": stmt.excluded.enabled_channels,
                                         "updated_at": now, "muted_until": None}))
    await session.commit()
    return {"channels": data.channels, "inherited": False}


@router.delete("/preferences")
async def inherit_preferences(counterparty_id: UUID, session: SessionDep, user: CurrentUserDep):
    await check_scope(session, user, counterparty_id)
    await session.execute(delete(Preference).where(
        Preference.user_id == user.id, Preference.counterparty_id == counterparty_id,
        Preference.notification_type.in_(EVENTS)))
    await session.commit()
    return await preferences(session, user, counterparty_id)
