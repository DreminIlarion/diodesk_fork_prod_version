from typing import Annotated, Any

from uuid import UUID

from fastapi import APIRouter, Depends, Path, status

from src.iam.dependencies import CurrentUserDep, get_current_user, require_role
from src.iam.domain.vo import UserRole
from src.iam.mappers import map_user_to_response
from src.iam.schemas import UserResponse
from src.shared.dependencies import PaginationDep
from src.shared.domain.exceptions import NotFoundError
from src.shared.schemas import Page

from .dependencies import (
    CounterpartyRepoDep,
    CounterpartyServiceDep,
    get_counterparty_or_404,
    paginate_counterparties,
)
from .mappers import map_counterparty_product_to_response
from .schemas import (
    BranchAdd,
    ContactPersonEdit,
    ContactPersonIn,
    CounterpartyCreate,
    CounterpartyEdit,
    CounterpartyProductCreate,
    CounterpartyProductResponse,
    CounterpartyProductUpdate,
    CounterpartyResponse,
)

REQUIRED_ROLES = UserRole.staff_roles() | {UserRole.CUSTOMER_ADMIN}
router = APIRouter(prefix="/counterparties", tags=["Контрагенты"])


@router.post(
    path="",
    response_model=CounterpartyResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Создать контрагента",
)
async def create_counterparty(
        data: CounterpartyCreate, service: CounterpartyServiceDep
) -> CounterpartyResponse:
    return await service.create(data)


@router.get(
    path="/{counterparty_id}",
    response_model=CounterpartyResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(get_current_user)],
    summary="Получить контрагента",
)
async def get_counterparty(
        counterparty: CounterpartyResponse = Depends(get_counterparty_or_404),
) -> CounterpartyResponse:
    return counterparty


@router.post(
    path="/{counterparty_id}",
    response_model=CounterpartyResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Добавление обособленного подразделения",
)
async def add_branch(
        counterparty_id: Annotated[
            UUID,
            Path(..., description="ID контрагента, к которому нужно привязать нового")
        ],
        data: BranchAdd,
        service: CounterpartyServiceDep
) -> CounterpartyResponse:
    return await service.add_branch(counterparty_id, data)


@router.patch(
    path="/{counterparty_id}",
    status_code=status.HTTP_200_OK,
    response_model=CounterpartyResponse,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Отредактировать контрагента",
)
async def edit_counterparty(
        counterparty_id: UUID, data: CounterpartyEdit, service: CounterpartyServiceDep
) -> CounterpartyResponse:
    return await service.edit(counterparty_id, data)


@router.get(
    path="",
    response_model=Page[CounterpartyResponse],
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Получение списка контрагентов",
)
async def get_counterparties(
        counterparties: Page[CounterpartyResponse] = Depends(paginate_counterparties),
) -> Page[CounterpartyResponse]:
    return counterparties


@router.delete(
    path="/{counterparty_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Удаление контрагента",
    description="Soft-delete метод, делает контрагента не активным не удаляя фактически"
)
async def delete_counterparty(counterparty_id: UUID, repository: CounterpartyRepoDep) -> None:
    counterparty = await repository.read(counterparty_id)
    if counterparty is None:
        raise NotFoundError(f"Counterparty with ID {counterparty_id} not found")
    counterparty.is_active = False
    await repository.update(counterparty)
    await repository.session.commit()


@router.post(
    path="/{counterparty_id}/contact-persons",
    status_code=status.HTTP_201_CREATED,
    response_model=CounterpartyResponse,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Добавление контактного лица контрагента"
)
async def add_contact_person(
        counterparty_id: UUID, data: ContactPersonIn, service: CounterpartyServiceDep
) -> CounterpartyResponse:
    return await service.add_contact_person(counterparty_id, data)


@router.patch(
    path="/{counterparty_id}/contact-persons/{contact_person_id}",
    status_code=status.HTTP_200_OK,
    response_model=CounterpartyResponse,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Редактирование контактного лица",
)
async def edit_contact_person(
    counterparty_id: UUID,
    contact_person_id: UUID,
    data: ContactPersonEdit,
    service: CounterpartyServiceDep,
) -> CounterpartyResponse:
    return await service.edit_contact_person(counterparty_id, contact_person_id, data)


@router.delete(
    path="/{counterparty_id}/contact-persons/{contact_person_id}",
    status_code=status.HTTP_200_OK,
    response_model=CounterpartyResponse,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Удаление контактного лица"
)
async def delete_contact_person(
        counterparty_id: UUID,
        contact_person_id: UUID,
        service: CounterpartyServiceDep,
) -> CounterpartyResponse:
    return await service.delete_contact_person(counterparty_id, contact_person_id)


@router.get(
    path="/{counterparty_id}/customers",
    status_code=status.HTTP_200_OK,
    response_model=Page[UserResponse],
    dependencies=[Depends(require_role({UserRole.CUSTOMER_ADMIN} | UserRole.staff_roles()))],
    summary="Получение клиентов контрагента",
    description="Доступно с ролью `customer_admin` и выше",
)
async def get_counterparty_customers(
        counterparty_id: UUID, params: PaginationDep, repository: CounterpartyRepoDep
) -> Page[dict[str, Any]]:
    page = await repository.get_customers(counterparty_id, params)
    return page.to_response(map_user_to_response)


@router.post(
    path="/{counterparty_id}/products",
    status_code=status.HTTP_201_CREATED,
    response_model=CounterpartyProductResponse,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Привязка программного продукта к контрагенту"
)
async def link_counterparty_product(
        counterparty_id: UUID,
        data: CounterpartyProductCreate,
        service: CounterpartyServiceDep,
) -> CounterpartyProductResponse:
    return await service.link_product(counterparty_id, data)


@router.get(
    path="/{counterparty_id}/products",
    status_code=status.HTTP_200_OK,
    response_model=Page[CounterpartyProductResponse],
    summary="Получение программных продуктов контрагента"
)
async def get_counterparty_products(
        counterparty_id: UUID,
        pagination: PaginationDep,
        repository: CounterpartyRepoDep,
        current_user: CurrentUserDep,
) -> Page[CounterpartyProductResponse]:
    roles = set(current_user.roles)
    if roles & UserRole.customer_roles():
        if current_user.counterparty_id != counterparty_id:
            raise NotFoundError("Counterparty not found")
    elif not roles & UserRole.staff_roles():
        raise NotFoundError("Counterparty not found")
    page = await repository.get_products(counterparty_id, pagination)
    return page.to_response(map_counterparty_product_to_response)


@router.patch(
    path="/{counterparty_id}/products/{link_id}",
    status_code=status.HTTP_200_OK,
    response_model=CounterpartyProductResponse,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Изменение серийного номера продукта контрагента",
)
async def update_counterparty_product(
        counterparty_id: UUID,
        link_id: UUID,
        data: CounterpartyProductUpdate,
        service: CounterpartyServiceDep,
) -> CounterpartyProductResponse:
    return await service.update_product_link(counterparty_id, link_id, data)


@router.delete(
    path="/{counterparty_id}/products/{link_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role(REQUIRED_ROLES))],
    summary="Отвязка программного продукта от контрагента"
)
async def unlink_counterparty_product(
        counterparty_id: UUID,
        link_id: UUID,
        service: CounterpartyServiceDep,
) -> None:
    await service.unlink_product(counterparty_id, link_id)
