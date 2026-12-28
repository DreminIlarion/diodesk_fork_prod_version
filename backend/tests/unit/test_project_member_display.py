from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole
from src.projects.domain.entities import ProjectMember
from src.projects.domain.vo import MemberRole
from src.projects.services.member import ProjectMemberService


@pytest.mark.asyncio
@pytest.mark.parametrize("role", [UserRole.CUSTOMER, UserRole.CUSTOMER_ADMIN])
async def test_member_names_are_scoped_to_company(role):
    project_id, company_id, owner = uuid4(), uuid4(), uuid4()
    project = SimpleNamespace(counterparty_id=company_id, owner_id=owner)
    member = ProjectMember(project_id=project_id, roles={MemberRole.OWNER}, user_id=owner, created_by=owner)
    profile = SimpleNamespace(id=owner, full_name=None, username=SimpleNamespace(value="admin"), avatar_url=None)
    users = AsyncMock()
    users.get_by_ids.return_value = [profile]
    service = ProjectMemberService(
        uow=AsyncMock(), event_publisher=AsyncMock(), user_repo=users,
        project_repo=SimpleNamespace(read=AsyncMock(return_value=project)),
        member_repo=SimpleNamespace(list_by_project=AsyncMock(return_value=[member])),
    )
    other = Subject(id=uuid4(), type=SubjectType.USER, roles=[role], counterparty_id=uuid4())
    with pytest.raises(PermissionDeniedError):
        await service.get_members(project_id, other)
    users.get_by_ids.assert_not_awaited()

    viewer = Subject(id=uuid4(), type=SubjectType.USER, roles=[role], counterparty_id=company_id)
    result = await service.get_members(project_id, viewer)
    assert result[0].display_name == "admin"
    assert "email" not in result[0].model_dump()
    users.get_by_ids.assert_awaited_once_with([owner])
