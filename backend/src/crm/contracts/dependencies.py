from typing import Annotated
from uuid import UUID

from fastapi import Depends, Query

from src.iam.dependencies import CurrentSubjectDep
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole
from src.projects.dependencies import ProjectRepoDep
from src.shared.dependencies import PaginationDep, SessionDep
from src.shared.schemas import Page

from ..dependencies import CounterpartyRepoDep
from ..mappers import map_counterparty_to_response  # noqa: F401
from .domain.repo import ContractFilters, ContractRepository
from .infra.repos import SqlContractRepository
from .mappers import map_contract_to_response
from .schemas import ContractResponse
from .services import ContractService


def get_contract_repo(session: SessionDep) -> SqlContractRepository:
    return SqlContractRepository(session)


ContractRepoDep = Annotated[ContractRepository, Depends(get_contract_repo)]


def contract_scope(subject: CurrentSubjectDep) -> UUID | None:
    if subject.is_user:
        if subject.has_any_role(UserRole.customer_roles()):
            if subject.counterparty_id is not None:
                return subject.counterparty_id
        elif subject.has_any_role(UserRole.staff_roles()):
            return None
    raise PermissionDeniedError("Contract access denied")


ScopeDep = Annotated[UUID | None, Depends(contract_scope)]


def get_contract_service(
        session: SessionDep,
        repo: ContractRepoDep,
        counterparty_repo: CounterpartyRepoDep,
        projects: ProjectRepoDep,
        scope: ScopeDep,
) -> ContractService:
    return ContractService(session, repo, counterparty_repo, projects, scope)


ContractServiceDep = Annotated[ContractService, Depends(get_contract_service)]


def get_contract_filters(
        counterparty_id: Annotated[
            UUID | None, Query(..., description="Фильтр по контрагенту")
        ] = None,
        project_id: Annotated[
            UUID | None, Query(..., description="Фильтр по проекту")
        ] = None,
) -> ContractFilters:
    return ContractFilters(counterparty_id=counterparty_id, project_id=project_id)

ContractFiltersDep = Annotated[ContractFilters, Depends(get_contract_filters)]


async def paginate_contracts(
        pagination: PaginationDep,
        scope: ScopeDep,
        filters: ContractFiltersDep,
        repo: ContractRepoDep,
) -> Page[ContractResponse]:
    if scope is not None:
        if filters.counterparty_id not in (None, scope):
            return Page.create([], 0, pagination.page, pagination.size)
        filters = ContractFilters(counterparty_id=scope, project_id=filters.project_id)
    page = await repo.paginate(pagination, filters)
    result = []
    for contract in page.items:
        project_ids = await repo.get_project_ids(contract.id)
        result.append(map_contract_to_response(contract, project_ids=project_ids))
    return Page.create(result, page.total_items, page.page, page.size)