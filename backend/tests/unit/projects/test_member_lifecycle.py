from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock
from uuid import uuid4

from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.vo import UserRole
from src.iam.domain.exceptions import PermissionDeniedError
from src.projects.domain.entities import Project
from src.projects.domain.vo import MemberRole, ProjectStatus, ProjectKey
from src.projects.schemas import ProjectMemberCreate
from src.projects.services.member import ProjectMemberService
from src.shared.domain.exceptions import AlreadyExistsError, InvalidStateError


class MemberLifecycleTest(IsolatedAsyncioTestCase):
    def setUp(self):
        self.admin = Subject(id=uuid4(), type=SubjectType.USER, roles=[UserRole.ADMIN])
        self.project = Project(name="Example", key=ProjectKey("QA"), status=ProjectStatus.ACTIVE,
                               owner_id=self.admin.id, created_by=self.admin.id)
        self.actor = uuid4()
        self.rows = {}
        self.repo = AsyncMock()
        self.repo.find.side_effect = lambda pid, uid: self.rows.get((pid, uid))
        self.repo.create.side_effect = self.repo.update.side_effect = self.save
        projects = AsyncMock()
        projects.read.return_value = self.project
        users = AsyncMock()
        users.read.return_value = SimpleNamespace(roles=[UserRole.SUPPORT_AGENT], is_active=True)
        self.service = ProjectMemberService(AsyncMock(), projects, self.repo, users, AsyncMock())

    def save(self, member):
        self.rows[(member.project_id, member.user_id)] = member

    async def add(self, role):
        data = ProjectMemberCreate(user_id=self.actor, project_roles={role})
        return await self.service.add_member(self.project.id, data, self.admin)

    async def test_rejoin_replaces_roles_without_duplicate(self):
        await self.add(MemberRole.MANAGER)
        with self.assertRaises(AlreadyExistsError):
            await self.add(MemberRole.MANAGER)
        row = self.rows[(self.project.id, self.actor)]
        await self.service.remove_member(self.project.id, self.actor, self.admin)
        self.assertTrue(row.is_deleted)
        former = Subject(id=self.actor, type=SubjectType.USER, roles=[UserRole.SUPPORT_AGENT])
        permission = await self.service.authz_service.can_manage_project(former, self.project.id)
        self.assertFalse(permission.allowed)
        result = await self.add(MemberRole.VIEWER)
        self.assertTrue(result.is_active)
        self.assertEqual(result.project_roles, {MemberRole.VIEWER})
        self.assertEqual(self.rows[(self.project.id, self.actor)].id, row.id)
        self.repo.create.assert_awaited_once()

    async def test_owner_protected(self):
        with self.assertRaises(PermissionDeniedError):
            await self.add(MemberRole.OWNER)
        self.actor = self.admin.id
        self.save(self.project.create_member(self.actor, [MemberRole.OWNER], self.actor))
        with self.assertRaises(InvalidStateError):
            await self.service.remove_member(self.project.id, self.actor, self.admin)


if __name__ == "__main__":
    import unittest
    unittest.main()
