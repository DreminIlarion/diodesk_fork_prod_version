from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from fastapi import HTTPException

from src.comments.access import CommentAccess, require_visibility
from src.comments.domain.vo import AggregateReference, AggregateType, CommentVisibility as Visibility
from src.comments.schemas import CommentCreate
from src.comments.services.comment import CommentService
from src.comments.services.reaction import ReactionService
from src.iam.domain.authz import Subject, SubjectType
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole as Role
from src.shared.schemas import Pagination
from src.tickets.access import check_owner


def viewer(role):
    return Subject(id=uuid4(), type=SubjectType.USER, roles=[role], counterparty_id=uuid4())


@pytest.fixture
def ref():
    return AggregateReference(id=uuid4(), type=AggregateType.TICKET)


@pytest.fixture
def service():
    return CommentService(access=CommentAccess(AsyncMock()), uow=AsyncMock(),
                          comment_repo=AsyncMock(), reaction_repo=AsyncMock(),
                          event_publisher=AsyncMock())


@pytest.mark.asyncio
@pytest.mark.parametrize("role", [Role.CUSTOMER, Role.CUSTOMER_ADMIN])
@pytest.mark.parametrize("same_company", [True, False])
@pytest.mark.parametrize("own", [True, False])
async def test_ticket_thread_scope(service, ref, role, same_company, own):
    user = viewer(role)
    service.access.tickets.read.return_value = SimpleNamespace(
        counterparty_id=user.counterparty_id if same_company else uuid4(),
        reporter_id=user.id if own else uuid4(), deleted_at=None,
    )
    if same_company and (own or role == Role.CUSTOMER_ADMIN):
        await service.access.aggregate(user, ref)
        service.access.tickets.read.assert_awaited_once_with(ref.id)
        return
    with pytest.raises(PermissionDeniedError):
        await service.get_comments(ref, Pagination(page=1, size=10), user, set())
    with pytest.raises(PermissionDeniedError):
        await service.create_comment(ref, CommentCreate(text="test", visibility=Visibility.PUBLIC), user)
    service.comment_repo.paginate.assert_not_awaited()
    service.comment_repo.create.assert_not_awaited()
    service.uow.commit.assert_not_awaited()


@pytest.mark.asyncio
@pytest.mark.parametrize("role", [Role.CUSTOMER, Role.CUSTOMER_ADMIN])
@pytest.mark.parametrize("visibility", [Visibility.NOTE, Visibility.INTERNAL])
async def test_customer_public_only(service, ref, role, visibility):
    user = viewer(role)
    service.access.tickets.read.return_value = SimpleNamespace(
        counterparty_id=user.counterparty_id, reporter_id=user.id, deleted_at=None,
    )
    with pytest.raises(PermissionDeniedError):
        await service.get_comments(ref, Pagination(page=1, size=5), user, {visibility})
    with pytest.raises(PermissionDeniedError):
        await service.create_comment(ref, CommentCreate(text="test", visibility=visibility), user)
    service.comment_repo.create.assert_not_awaited()
    service.comment_repo.paginate.assert_not_awaited()


@pytest.mark.parametrize("role", [Role.ADMIN, Role.SUPPORT_MANAGER, Role.SUPPORT_AGENT])
def test_staff_notes_are_personal(role):
    user = viewer(role)
    require_visibility(user, Visibility.INTERNAL)
    require_visibility(user, Visibility.NOTE, user.id)
    with pytest.raises(PermissionDeniedError):
        require_visibility(user, Visibility.NOTE, uuid4())


@pytest.mark.asyncio
@pytest.mark.parametrize("role", [Role.CUSTOMER, Role.CUSTOMER_ADMIN])
@pytest.mark.parametrize("legacy", [True, False])
async def test_attachment_inherits_thread_visibility(role, legacy):
    user = viewer(role)
    session = AsyncMock()
    ticket_id, comment_id = uuid4(), uuid4()
    ticket = SimpleNamespace(counterparty_id=user.counterparty_id, reporter_id=user.id, deleted_at=None)
    comment = SimpleNamespace(ticket_id=ticket_id if legacy else None, aggregate_id=ticket_id,
                              aggregate_type=AggregateType.TICKET, deleted_at=None, visibility=Visibility.PUBLIC)
    session.get.side_effect = lambda model, key: {ticket_id: ticket, comment_id: comment}[key]
    await check_owner(user, session, "comment", comment_id)
    for visibility in (Visibility.INTERNAL, Visibility.NOTE):
        comment.visibility = visibility
        with pytest.raises(HTTPException) as exc:
            await check_owner(user, session, "comment", comment_id)
        assert exc.value.status_code == 404
    comment.visibility = Visibility.PUBLIC
    ticket.counterparty_id = uuid4()
    with pytest.raises(HTTPException) as exc:
        await check_owner(user, session, "comment", comment_id)
    assert exc.value.status_code == 404


@pytest.mark.asyncio
@pytest.mark.parametrize("role", [Role.CUSTOMER, Role.CUSTOMER_ADMIN])
async def test_foreign_thread_stops_replies_and_reactions_before_write(service, ref, role):
    user = viewer(role)
    service.access.tickets.read.return_value = SimpleNamespace(
        counterparty_id=uuid4(), reporter_id=user.id, deleted_at=None,
    )
    comment_id = uuid4()
    service.comment_repo.read.return_value = SimpleNamespace(
        aggregate=ref, author_id=user.id, visibility=Visibility.PUBLIC, deleted_at=None,
    )
    reactions = ReactionService(service.access, service.uow, service.comment_repo,
                                service.reaction_repo, service.event_publisher)
    with pytest.raises(PermissionDeniedError):
        await reactions.toggle(comment_id, user, "👍")
    with pytest.raises(PermissionDeniedError):
        await service.add_reply(comment_id, CommentCreate(text="test", visibility=Visibility.PUBLIC), user)
    with pytest.raises(PermissionDeniedError):
        await service.edit_comment(comment_id, "test", user)
    with pytest.raises(PermissionDeniedError):
        await service.delete_comment(comment_id, user)
    service.comment_repo.create.assert_not_awaited()
    service.comment_repo.update.assert_not_awaited()
    service.reaction_repo.find.assert_not_awaited()
    service.uow.commit.assert_not_awaited()
