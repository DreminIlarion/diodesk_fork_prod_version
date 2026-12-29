from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.crm.router import get_counterparty_products
from src.iam.domain.vo import UserRole
from src.shared.domain.exceptions import NotFoundError
from src.shared.schemas import Page, Pagination
from src.tasks.domain.entities import Task
from src.tasks.domain.vo import TaskNumber


@pytest.mark.asyncio
@pytest.mark.parametrize("role", [UserRole.CUSTOMER, UserRole.CUSTOMER_ADMIN])
async def test_company_products_only_for_current_customer(role):
    customer = SimpleNamespace(roles=[role], counterparty_id=uuid4())
    repo = AsyncMock()
    repo.get_products.return_value = Page.create([], 0, 1, 10)
    pagination = Pagination(page=1, size=10)
    with pytest.raises(NotFoundError):
        await get_counterparty_products(uuid4(), pagination, repo, customer)
    repo.get_products.assert_not_awaited()
    await get_counterparty_products(customer.counterparty_id, pagination, repo, customer)
    repo.get_products.assert_awaited_once_with(customer.counterparty_id, pagination)


def test_archive_keeps_task_data_and_timestamp():
    employee = uuid4()
    task = Task.create(number=TaskNumber("TASK-001"), title="Проверка", created_by=employee)
    original = task.id, task.title, task.number, task.created_by
    assert not task.is_deleted
    task.archive(employee)
    stamp = task.deleted_at
    assert task.is_deleted and stamp is not None
    task.archive(employee)
    assert task.deleted_at == stamp
    assert (task.id, task.title, task.number, task.created_by) == original
