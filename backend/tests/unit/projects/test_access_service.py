from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.vo import UserRole as Role
from src.projects.domain.authz import ProjectAuthZService
from src.projects.domain.vo import MemberRole as Member


def actor(role):
    return Subject(id=uuid4(), type=SubjectType.USER, roles=[role])


def service(role, deleted=False):
    repo = AsyncMock()
    repo.find.return_value = None if role is None else SimpleNamespace(
        roles={role}, is_deleted=deleted, has_role={role}.__contains__,
    )
    return ProjectAuthZService(repo)


@pytest.mark.parametrize("role", list(Role))
def test_create_project_requires_staff(role):
    expected = role in {Role.ADMIN, Role.SUPPORT_MANAGER, Role.SUPPORT_AGENT,
                        Role.ACCOUNT_MANAGER, Role.DEVELOPER, Role.FINANCE}
    assert ProjectAuthZService.can_create_project(actor(role)).allowed is expected


@pytest.mark.asyncio
@pytest.mark.parametrize("role,member,deleted,allowed", [
    (Role.ADMIN, None, False, True),
    (Role.SUPPORT_AGENT, Member.OWNER, False, True),
    (Role.SUPPORT_AGENT, Member.OWNER, True, False),
    (Role.SUPPORT_MANAGER, Member.MANAGER, False, False),
    (Role.CUSTOMER_ADMIN, Member.CUSTOMER_MANAGER, False, False),
    (Role.CUSTOMER, None, False, False),
])
async def test_archive_project(role, member, deleted, allowed):
    auth = service(member, deleted)
    result = await auth.can_archive_project(actor(role), uuid4())
    assert result.allowed is allowed


@pytest.mark.asyncio
@pytest.mark.parametrize("role,member,invitee,target,allowed", [
    (Role.ADMIN, None, Role.SUPPORT_AGENT, Member.OWNER, False),
    (Role.ADMIN, None, Role.CUSTOMER, Member.MANAGER, False),
    (Role.ADMIN, None, Role.SUPPORT_AGENT, Member.MANAGER, True),
    (Role.SUPPORT_AGENT, None, Role.SUPPORT_AGENT, Member.CONTRIBUTOR, False),
    (Role.SUPPORT_AGENT, Member.OWNER, Role.SUPPORT_AGENT, Member.MANAGER, True),
    (Role.SUPPORT_AGENT, Member.MANAGER, Role.CUSTOMER, Member.CUSTOMER, True),
    (Role.SUPPORT_AGENT, Member.CONTRIBUTOR, Role.SUPPORT_AGENT, Member.CONTRIBUTOR, True),
    (Role.SUPPORT_AGENT, Member.CONTRIBUTOR, Role.SUPPORT_AGENT, Member.MANAGER, False),
    (Role.CUSTOMER_ADMIN, Member.CUSTOMER_MANAGER, Role.CUSTOMER, Member.CUSTOMER, True),
    (Role.CUSTOMER_ADMIN, Member.CUSTOMER_MANAGER, Role.SUPPORT_AGENT, Member.MANAGER, False),
    (Role.CUSTOMER, Member.CUSTOMER, Role.CUSTOMER, Member.CUSTOMER, False),
])
async def test_add_member(role, member, invitee, target, allowed):
    auth = service(member)
    project = SimpleNamespace(id=uuid4())
    user = actor(role)
    result = await auth.can_add_member(user, project, actor(invitee), {target})
    auth.member_repo.find.assert_awaited_once_with(project.id, user.id)
    assert result.allowed is allowed


@pytest.mark.asyncio
async def test_deleted_manager_cannot_add_member():
    auth = service(Member.MANAGER, deleted=True)
    result = await auth.can_add_member(
        actor(Role.SUPPORT_AGENT), SimpleNamespace(id=uuid4()),
        actor(Role.CUSTOMER), {Member.CUSTOMER},
    )
    assert not result.allowed
