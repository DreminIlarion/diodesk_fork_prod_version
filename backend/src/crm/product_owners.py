from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..shared.schemas import Page
from .infra.models import CounterpartyOrm, CounterpartyProductOrm


class ProductOwner(BaseModel):
    id: UUID
    counterparty_id: UUID
    name: str
    serial_number: str | None


async def list_product_owners(
    session: AsyncSession, product_id: UUID, page: int, size: int,
) -> Page[ProductOwner]:
    link, company = CounterpartyProductOrm, CounterpartyOrm
    stmt = (
        select(link.id, link.counterparty_id, company.name, link.serial_number)
        .join(company, company.id == link.counterparty_id)
        .where(
            link.product_id == product_id,
            link.deleted_at.is_(None),
            company.deleted_at.is_(None),
        )
    )
    total = await session.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = await session.execute(
        stmt.order_by(company.name, company.id, link.serial_number, link.id)
        .offset((page - 1) * size).limit(size)
    )
    items = [ProductOwner.model_validate(row) for row in rows.mappings()]
    return Page[ProductOwner].create(items, total or 0, page, size)
