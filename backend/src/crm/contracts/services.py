from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from src.projects.domain.repos import ProjectRepository
from src.shared.domain.exceptions import NotFoundError

from ..domain.repo import CounterpartyRepository  # чтобы проверить контрагента
from .domain.entities import Contract, ContractRate
from .domain.repo import ContractRepository
from .mappers import map_contract_to_response
from .schemas import ContractCreate, ContractResponse, ContractUpdate


class ContractService:
    def __init__(
            self,
            session: AsyncSession,
            repository: ContractRepository,
            counterparty_repository: CounterpartyRepository,
            projects: ProjectRepository,
            scope: UUID | None,
    ) -> None:
        self.session = session
        self.repository = repository
        self.counterparty_repository = counterparty_repository
        self.projects = projects
        self.scope = scope

    async def _check_projects(self, company: UUID, ids: list[UUID] | None) -> None:
        for project_id in set(ids or []):
            project = await self.projects.read(project_id)
            if project is None or project.counterparty_id != company:
                raise NotFoundError("Project not found")

    async def _ensure_counterparty(self, counterparty_id: UUID) -> None:
        counterparty = await self.counterparty_repository.read(counterparty_id)
        if counterparty is None:
            raise NotFoundError(f"Counterparty with ID {counterparty_id} not found")

    async def create(self, data: ContractCreate) -> ContractResponse:
        if self.scope is not None and data.counterparty_id != self.scope:
            raise NotFoundError("Counterparty not found")
        await self._ensure_counterparty(data.counterparty_id)
        await self._check_projects(data.counterparty_id, data.project_ids)

        contract = Contract(
            counterparty_id=data.counterparty_id,
            name=data.name,
            date_start=data.date_start,
            date_end=data.date_end,
            status=data.status,
            type=data.type,
            period=data.period,
            sum=data.sum,
        )
        contract.rates = [
            ContractRate(
                contract_id=contract.id,
                type_rate=r.type_rate,
                rate=r.rate,
                unit_measurement_rate=r.unit_measurement_rate,
                hours_subscription=r.hours_subscription,
                hours_its=r.hours_its,
            )
            for r in data.rates
        ]

        await self.repository.create(contract)
        await self.session.flush()
        if data.project_ids:
            await self.repository.set_project_ids(contract.id, data.project_ids)
        await self.session.commit()
        project_ids = await self.repository.get_project_ids(contract.id)
        return map_contract_to_response(contract, project_ids=project_ids)

    async def _contract(self, contract_id: UUID) -> Contract:
        contract = await self.repository.read(contract_id)
        if contract is None or (self.scope is not None and contract.counterparty_id != self.scope):
            raise NotFoundError("Contract not found")
        return contract

    async def get(self, contract_id: UUID) -> ContractResponse:
        contract = await self._contract(contract_id)
        project_ids = await self.repository.get_project_ids(contract.id)
        return map_contract_to_response(contract, project_ids=project_ids)

    async def update(self, contract_id: UUID, data: ContractUpdate) -> ContractResponse:
        contract = await self._contract(contract_id)

        await self._check_projects(contract.counterparty_id, data.project_ids)
        new_rates = None
        if data.rates is not None:
            new_rates = [
                ContractRate(
                    contract_id=contract.id,
                    type_rate=r.type_rate,
                    rate=r.rate,
                    unit_measurement_rate=r.unit_measurement_rate,
                    hours_subscription=r.hours_subscription,
                    hours_its=r.hours_its,
                )
                for r in data.rates
            ]

        contract.update(
            name=data.name,
            date_start=data.date_start,
            date_end=data.date_end,
            status=data.status,
            type=data.type,
            period=data.period,
            sum=data.sum,
            rates=new_rates,
        )
        await self.repository.update(contract)
        if data.project_ids is not None:
            await self.repository.set_project_ids(contract.id, data.project_ids)
        await self.session.commit()
        project_ids = await self.repository.get_project_ids(contract.id)
        return map_contract_to_response(contract, project_ids=project_ids)

    async def delete(self, contract_id: UUID) -> None:
        await self._contract(contract_id)
        await self.repository.delete(contract_id)
        await self.session.commit()

    async def link_project(self, contract_id: UUID, project_id: UUID) -> None:
        contract = await self._contract(contract_id)
        await self._check_projects(contract.counterparty_id, [project_id])
        ids = await self.repository.get_project_ids(contract_id)
        if project_id not in ids:
            await self.repository.set_project_ids(contract_id, ids + [project_id])
        await self.session.commit()

    async def unlink_project(self, contract_id: UUID, project_id: UUID) -> None:
        contract = await self._contract(contract_id)
        await self._check_projects(contract.counterparty_id, [project_id])
        ids = await self.repository.get_project_ids(contract_id)
        if project_id in ids:
            await self.repository.set_project_ids(
                contract_id, [x for x in ids if x != project_id]
            )
        await self.session.commit()