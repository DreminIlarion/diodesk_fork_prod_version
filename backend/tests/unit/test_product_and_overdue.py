from datetime import date
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock
from uuid import uuid4

from src.products.domain.entities import SoftwareProduct
from src.products.domain.vo import ProductCategory, ProductStatus
from src.products.schemas import ProductUpdate
from src.products.services import ProductService
from src.tasks.dependencies import get_kanban_query


class RegressionTests(IsolatedAsyncioTestCase):
    def test_due_date_is_not_varchar(self):
        query = get_kanban_query(overdue_only=True)
        due = next(term for term in query.filters if term.field == "dueDate")
        self.assertIs(type(due.value), date)

    async def test_edit_preserves_registration_and_supports_clear(self):
        repo = AsyncMock()
        product = SoftwareProduct(name="Demo", vendor="Vendor", registration_number="123",
                                  category=ProductCategory.OTHER, description="Original")
        repo.read.return_value = product
        service = ProductService(AsyncMock(), repo)
        actor = uuid4()
        edited = await service.update(product.id, ProductUpdate(
            name="New name", description=None, version="2", status=ProductStatus.BETA,
            attributes={"notes": "Updated"}), actor)
        self.assertEqual(edited.registration_number, "123")
        self.assertEqual(edited.name, "New name")
        self.assertEqual(edited.vendor, "Vendor")
        self.assertEqual(edited.attributes, {"notes": "Updated"})
        self.assertEqual(edited.status, ProductStatus.BETA)
        self.assertEqual(edited.updated_by, actor)
        self.assertIsNone(edited.description)

    async def test_category_change_requires_matching_attributes(self):
        repo = AsyncMock()
        product = SoftwareProduct(name="Demo", vendor="Vendor", category=ProductCategory.OTHER)
        repo.read.return_value = product
        service = ProductService(AsyncMock(), repo)
        with self.assertRaises(ValueError):
            await service.update(product.id, ProductUpdate(category=ProductCategory.WEB), uuid4())
        repo.update.assert_not_awaited()


if __name__ == "__main__":
    import unittest
    unittest.main()
