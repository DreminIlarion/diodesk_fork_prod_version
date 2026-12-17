from uuid import uuid4

import pytest

from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole
from src.tasks.router import require_task_staff, router, v2_router


@pytest.mark.parametrize("api", [router, v2_router])
def test_every_task_route_checks_staff(api):
    assert api.routes
    for route in api.routes:
        assert any(dep.call is require_task_staff for dep in route.dependant.dependencies)


@pytest.mark.parametrize("role", list(UserRole))
def test_task_visibility(role):
    subject = Subject(id=uuid4(), type=SubjectType.USER, roles=[role])
    if role in (UserRole.CUSTOMER, UserRole.CUSTOMER_ADMIN):
        with pytest.raises(PermissionDeniedError):
            require_task_staff(subject)
    else:
        require_task_staff(subject)


@pytest.mark.parametrize("roles", [[], [UserRole.ADMIN, UserRole.CUSTOMER]])
def test_invalid_task_roles_denied(roles):
    with pytest.raises(PermissionDeniedError):
        require_task_staff(Subject(id=uuid4(), type=SubjectType.USER, roles=roles))
