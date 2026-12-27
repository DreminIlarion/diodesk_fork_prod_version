from uuid import uuid4

import pytest
from fastapi import HTTPException

from src.crm.infra.models import CounterpartyOrm, CounterpartyType
from src.iam.domain.vo import UserRole
from src.iam.schemas import CurrentUser
from src.notifications.domain.vo import ChannelType, NotificationType
from src.notifications.infra.repos import SqlUserPreferenceRepository
from src.notifications.preferences import (
    EVENTS, Rules, inherit_preferences, preferences, save_preferences,
)


@pytest.mark.asyncio
@pytest.mark.integration
async def test_notification_preferences(session):
    company = uuid4()
    session.add(CounterpartyOrm(
        id=company, name="Test", legal_name="Test", counterparty_type=next(iter(CounterpartyType)),
        inn="1234567890", contact_persons=[], is_active=True,
    ))
    await session.commit()
    agent = CurrentUser(id=uuid4(), roles=[UserRole.SUPPORT_AGENT], email="agent@example.com")
    customer = CurrentUser(id=uuid4(), roles=[UserRole.CUSTOMER], email="user@example.com")
    kind = NotificationType.COMMENT_ADDED
    repo = SqlUserPreferenceRepository(session)
    default = await preferences(session, agent)
    assert default["channels"][kind] == [ChannelType.IN_APP]
    email = Rules(channels={k: {ChannelType.EMAIL} for k in EVENTS})
    off = Rules(channels={k: set() for k in EVENTS})
    await save_preferences(email, session, agent)
    await save_preferences(email, session, agent)
    assert (await preferences(session, agent, company))["inherited"]
    await save_preferences(off, session, agent, company)
    assert not (await repo.get_for_notification(agent.id, kind, company)).enabled_channels
    assert (await repo.get_for_notification(agent.id, kind, uuid4())).enabled_channels == {ChannelType.EMAIL}
    assert (await preferences(session, customer))["channels"][kind] == [ChannelType.IN_APP]
    await save_preferences(off, session, customer)
    assert not (await repo.get_for_notification(customer.id, kind, company)).enabled_channels
    for action in (preferences(session, customer, company),
                   save_preferences(email, session, customer, company),
                   inherit_preferences(company, session, customer)):
        with pytest.raises(HTTPException) as denied:
            await action
        assert denied.value.status_code == 403
    restored = await inherit_preferences(company, session, agent)
    assert restored["inherited"] and restored["channels"][kind] == ["email"]

    from src.notifications.domain.entities import Notification
    from src.notifications.infra.repos import SqlNotificationRepository
    from src.shared.schemas import Pagination

    feed = SqlNotificationRepository(session)
    for recipient, scope in [(agent, company), (agent, uuid4()), (customer, company)]:
        await feed.create(Notification(user_id=recipient.id, type=kind, title="Test",
                                       message="Test", data={"counterparty_id": str(scope)}))
    await session.commit()
    page = await feed.get_by_user(agent.id, Pagination(page=1, size=20), True, company)
    assert len(page.items) == 1
    assert await feed.get_unread_count(agent.id, company) == 1
    await feed.mark_all_as_read(agent.id, company)
    await session.commit()
    assert await feed.get_unread_count(agent.id, company) == 0
    assert await feed.get_unread_count(agent.id) == 1
    assert await feed.get_unread_count(customer.id, company) == 1
