from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from sqlalchemy.dialects import postgresql

from src.notifications.domain.vo import NotificationType
from src.notifications.infra.repos import SqlNotificationRepository
from src.shared.schemas import Pagination


@pytest.mark.asyncio
@pytest.mark.parametrize("filtered", [False, True])
async def test_notification_scope_for_list_count_and_bulk_read(filtered):
    session = AsyncMock()
    repo = SqlNotificationRepository(session)
    repo._paginate = AsyncMock()
    user, company = uuid4(), uuid4()
    types = [NotificationType.COMMENT_ADDED, NotificationType.TICKET_CREATED] if filtered else None

    await repo.get_by_user(user, Pagination(page=1, size=20), True, company, types)
    await repo.get_unread_count(user, company, types)
    await repo.mark_all_as_read(user, company, types)

    for operation in (repo._paginate, session.scalar, session.execute):
        statement = operation.await_args.args[0].compile(dialect=postgresql.dialect())
        assert user in statement.params.values()
        assert str(company) in statement.params.values()
        assert ("notifications.notification_type IN" in str(statement)) == filtered
        if filtered:
            assert types in statement.params.values()
