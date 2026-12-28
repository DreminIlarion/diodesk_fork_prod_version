from uuid import UUID

from fastapi import APIRouter, Depends, status

from ..iam.dependencies import CurrentUserDep, require_role
from ..iam.domain.constants import SUPPORT_TEAM
from ..shared.dependencies import PaginationDep, SessionDep
from ..crm.product_owners import ProductOwner, list_product_owners
from ..shared.schemas import Page
from ..shared.domain.exceptions import NotFoundError
from .dependencies import ProductFiltersDep, ProductRepoDep, ProductServiceDep
from .domain.vo import ProductCategory
from .mappers import map_product_to_response
from .schemas import (
    AttributesSchemaResponse,
    ProductCreate,
    ProductResponse,
    ProductUpdate,
    get_product_attributes_schema,
)

router = APIRouter(prefix="/products", tags=["Программные продукты"])


@router.post(
    path="",
    status_code=status.HTTP_201_CREATED,
    response_model=ProductResponse,
    summary="Создание программного продукта",
    description="Создаёт новую запись в справочнике"
)
async def create_product(
        current_user: CurrentUserDep, data: ProductCreate, service: ProductServiceDep
) -> ProductResponse:
    return await service.create(
        data,
        created_by=current_user.id,
        created_by_role=current_user.roles[0] if current_user.roles else None,
    )


@router.patch(
    path="/{product_id}",
    status_code=status.HTTP_200_OK,
    response_model=ProductResponse,
    dependencies=[Depends(require_role(SUPPORT_TEAM))],
    summary="Обновить программный продукт",
)
async def update_product(
        product_id: UUID,
        data: ProductUpdate,
        current_user: CurrentUserDep,
        service: ProductServiceDep,
) -> ProductResponse:
    return await service.update(product_id, data, updated_by=current_user.id)


@router.get(
    path="/categories/{category}/attributes-schema",
    status_code=status.HTTP_200_OK,
    response_model=AttributesSchemaResponse,
    summary="Получение JSON схемы аттрибутов продукта"
)
def get_product_category_attributes_schema(category: ProductCategory) -> AttributesSchemaResponse:
    schema = get_product_attributes_schema(category)
    return AttributesSchemaResponse(category=category, schema=schema)


@router.get(
    path="",
    status_code=status.HTTP_200_OK,
    response_model=Page[ProductResponse],
    dependencies=[Depends(require_role(SUPPORT_TEAM))],
    summary="Получение программных продуктов",
)
async def get_products(
        pagination: PaginationDep,
        filters: ProductFiltersDep,
        repository: ProductRepoDep,
) -> Page[ProductResponse]:
    page = await repository.paginate(
        pagination, category=filters.category, status=filters.status, search=filters.query
    )
    return page.to_response(map_product_to_response)


@router.get("/{product_id}", dependencies=[Depends(require_role(SUPPORT_TEAM))])
async def get_product(product_id: UUID, repository: ProductRepoDep) -> ProductResponse:
    product = await repository.read(product_id)
    if product is None:
        raise NotFoundError("Product not found")
    return map_product_to_response(product)


@router.get(
    "/{product_id}/counterparties",
    dependencies=[Depends(require_role(SUPPORT_TEAM))],
    summary="Контрагенты и серийные номера продукта",
)
async def get_product_counterparties(
    product_id: UUID, pagination: PaginationDep, session: SessionDep, repository: ProductRepoDep,
) -> Page[ProductOwner]:
    if await repository.read(product_id) is None:
        raise NotFoundError("Product not found")
    return await list_product_owners(session, product_id, pagination.page, pagination.size)
