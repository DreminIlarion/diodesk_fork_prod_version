from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, Mock
from uuid import uuid4

from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole
from src.shared.domain.exceptions import InvalidStateError
from src.tickets.services.ticket import TicketService


class PermanentDeleteTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.repo = AsyncMock()
        self.uow = AsyncMock()
        self.service = TicketService(
            uow=self.uow, ticket_repo=self.repo, project_repo=Mock(), user_repo=Mock(),
            counterparty_repo=Mock(), ticket_authz_service=Mock(), activity_log_recorder=Mock(),
            event_publisher=Mock(),
        )
        self.admin = Subject(id=uuid4(), type=SubjectType.USER, roles=[UserRole.ADMIN])
        self.ticket_id = uuid4()
        self.number = "QA-26-00000001"

    async def test_only_human_administrators(self):
        for kind in SubjectType:
            for role in UserRole:
                if kind == SubjectType.USER and role == UserRole.ADMIN:
                    continue
                with self.subTest(kind=kind, role=role), self.assertRaises(PermissionDeniedError):
                    await self.service.delete_permanently(
                        self.ticket_id, self.number, Subject(id=uuid4(), type=kind, roles=[role])
                    )
        self.repo.delete_permanently.assert_not_awaited()
        self.uow.commit.assert_not_awaited()

    async def test_confirmed_admin_deletion(self):
        await self.service.delete_permanently(self.ticket_id, self.number, self.admin)
        self.repo.delete_permanently.assert_awaited_once_with(self.ticket_id, self.number, self.admin.id)
        self.uow.commit.assert_awaited_once()

    async def test_no_commit_on_conflict(self):
        self.repo.delete_permanently.side_effect = InvalidStateError()
        with self.assertRaises(InvalidStateError):
            await self.service.delete_permanently(self.ticket_id, self.number, self.admin)
        self.uow.commit.assert_not_awaited()
