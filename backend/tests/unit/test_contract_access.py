from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock
from uuid import uuid4

from src.crm.contracts.dependencies import contract_scope, paginate_contracts
from src.crm.contracts.domain.repo import ContractFilters
from src.crm.contracts.services import ContractService
from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole
from src.shared.domain.exceptions import NotFoundError
from src.shared.schemas import Pagination


class ContractAccessTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.company = uuid4()
        self.other = uuid4()
        self.repo = AsyncMock()
        self.projects = AsyncMock()
        self.service = ContractService(AsyncMock(), self.repo, AsyncMock(), self.projects, self.company)

    def test_scope(self):
        for role in (UserRole.CUSTOMER, UserRole.CUSTOMER_ADMIN):
            subject = Subject(uuid4(), SubjectType.USER, roles=[role], counterparty_id=self.company)
            self.assertEqual(contract_scope(subject), self.company)
            with self.assertRaises(PermissionDeniedError):
                contract_scope(Subject(uuid4(), SubjectType.USER, roles=[role]))
        self.assertIsNone(contract_scope(Subject(uuid4(), SubjectType.USER, roles=[UserRole.SUPPORT_AGENT])))

    async def test_scope_applied_before_pagination(self):
        page = Pagination(page=1, size=10)
        project = uuid4()
        self.repo.paginate.return_value = SimpleNamespace(items=[], total_items=0, page=1, size=10)
        await paginate_contracts(page, self.company, ContractFilters(project_id=project), self.repo)
        self.repo.paginate.assert_awaited_once_with(page, ContractFilters(self.company, project))
        result = await paginate_contracts(page, self.company, ContractFilters(self.other), self.repo)
        self.assertEqual(result.total_items, 0)
        self.assertEqual(self.repo.paginate.await_count, 1)

    async def test_foreign_contract_denied_before_mutation(self):
        self.repo.read.return_value = SimpleNamespace(counterparty_id=self.other)
        cid = uuid4()
        for method, args in [(self.service.get, (cid,)), (self.service.delete, (cid,)),
                             (self.service.update, (cid, None)), (self.service.link_project, (cid, uuid4())),
                             (self.service.unlink_project, (cid, uuid4())),
                             (self.service.create, (SimpleNamespace(counterparty_id=self.other),))]:
            with self.assertRaises(NotFoundError):
                await method(*args)
        self.service.session.commit.assert_not_awaited()

    async def test_mismatched_project_denied(self):
        self.repo.read.return_value = SimpleNamespace(counterparty_id=self.company)
        self.projects.read.return_value = SimpleNamespace(counterparty_id=self.other)
        with self.assertRaises(NotFoundError):
            await self.service.link_project(uuid4(), uuid4())
        self.repo.set_project_ids.assert_not_awaited()


if __name__ == '__main__':
    import unittest
    unittest.main()
