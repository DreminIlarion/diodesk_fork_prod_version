from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, sentinel

import pytest

from src.iam.domain.exceptions import UnauthorizedError
from src.iam.domain.repos import UserRepository
from src.iam.domain.vo import Email, PasswordHash, Username
from src.iam.services import AuthService, parse_credential


@pytest.fixture(params=["user@EXAMPLE.COM", " Customer.One "], ids=["email", "username"])
def credential(request):
    return request.param


@pytest.fixture
def user_repo():
    return AsyncMock(spec=UserRepository)


@pytest.fixture
def auth_service(user_repo):
    return AuthService(
        uow=AsyncMock(),
        user_repo=user_repo,
        invitation_repo=AsyncMock(),
        counterparty_repo=AsyncMock(),
        token_store=AsyncMock(),
    )


@pytest.fixture
def verify_password(monkeypatch):
    verify = AsyncMock(return_value=True)
    monkeypatch.setattr("src.iam.services.verify_password_async", verify)
    return verify


@pytest.fixture
def create_tokens(monkeypatch):
    create = Mock(return_value=sentinel.tokens)
    monkeypatch.setattr("src.iam.services.create_tokens_for_user", create)
    return create


@pytest.fixture
def user(user_repo):
    user = SimpleNamespace(password_hash=PasswordHash("hashed-password"), is_active=True)
    user_repo.get_by_email.return_value = user
    user_repo.get_by_username.return_value = user
    return user


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("user@EXAMPLE.COM", Email("user@example.com")),
        (" Customer.One ", Username("customer.one")),
        ("customer1", Username("customer1")),
    ],
)
def test_parse_credential(raw, expected):
    identifier = parse_credential(raw)
    assert isinstance(identifier, type(expected))
    assert identifier.value == expected.value


async def test_authenticate_uses_repository_lookup_for_credential(
    credential, auth_service, user_repo, user, verify_password, create_tokens
):
    tokens = await auth_service.authenticate(credential, "password")

    if "@" in credential:
        lookup, other = user_repo.get_by_email, user_repo.get_by_username
        expected = Email("user@example.com")
    else:
        lookup, other = user_repo.get_by_username, user_repo.get_by_email
        expected = Username("customer.one")
    lookup.assert_awaited_once_with(expected)
    assert isinstance(lookup.await_args.args[0], type(expected))
    other.assert_not_awaited()
    verify_password.assert_awaited_once_with("password", "hashed-password")
    create_tokens.assert_called_once_with(user)
    assert tokens is sentinel.tokens


@pytest.mark.parametrize("raw", ["", "   ", "ab", "invalid credential!", "bad@", "a..b"])
async def test_authenticate_rejects_invalid_credential(
    raw, auth_service, user_repo, verify_password, create_tokens
):
    with pytest.raises(UnauthorizedError, match="Invalid credentials"):
        await auth_service.authenticate(raw, "password")

    user_repo.get_by_email.assert_not_awaited()
    user_repo.get_by_username.assert_not_awaited()
    verify_password.assert_not_awaited()
    create_tokens.assert_not_called()


async def test_authenticate_user_not_found(
    credential, auth_service, user_repo, verify_password, create_tokens
):
    user_repo.get_by_email.return_value = None
    user_repo.get_by_username.return_value = None

    with pytest.raises(UnauthorizedError, match="User not found by credential"):
        await auth_service.authenticate(credential, "password")

    verify_password.assert_not_awaited()
    create_tokens.assert_not_called()


async def test_authenticate_invalid_password(
    credential, auth_service, user, verify_password, create_tokens
):
    verify_password.return_value = False

    with pytest.raises(UnauthorizedError, match="Invalid password or user is not active"):
        await auth_service.authenticate(credential, "wrong-password")

    verify_password.assert_awaited_once_with("wrong-password", "hashed-password")
    create_tokens.assert_not_called()


async def test_authenticate_inactive_user(
    credential, auth_service, user, verify_password, create_tokens
):
    user.is_active = False

    with pytest.raises(UnauthorizedError, match="Invalid password or user is not active"):
        await auth_service.authenticate(credential, "password")

    create_tokens.assert_not_called()
