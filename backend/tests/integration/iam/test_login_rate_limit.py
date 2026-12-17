from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from ddf.ratelimit.redis import RedisRateLimiter
from fastapi import FastAPI, status
from httpx import ASGITransport, AsyncClient
from redis.asyncio import Redis

from src.core.settings import settings
from src.iam.dependencies import get_auth_service
from src.iam.domain.exceptions import UnauthorizedError
from src.iam.routers.auth import router
from src.iam.schemas import Tokens

LOGIN = "/api/v1/auth/login"


@pytest.fixture
async def login_app(redis_url):
    app = FastAPI()
    app.include_router(router, prefix="/api/v1")
    authenticate = AsyncMock(
        return_value=Tokens(access_token=uuid4().hex, refresh_token=uuid4().hex, expires_at=1)
    )
    app.dependency_overrides[get_auth_service] = lambda: SimpleNamespace(authenticate=authenticate)
    async with Redis.from_url(redis_url) as redis:
        app.state.rate_limiter = RedisRateLimiter(redis, prefix=f"test:login:{uuid4()}")
        yield app, authenticate


@pytest.mark.parametrize(
    ("credential", "equivalent"),
    [
        ("user@example.com", "user@EXAMPLE.COM"),
        ("support.one", " SUPPORT.One "),
    ],
)
async def test_login_limits_normalized_credential_across_ips(login_app, credential, equivalent):
    app, authenticate = login_app
    attempt_limit = 5
    async with (
        AsyncClient(
            transport=ASGITransport(app, client=("192.0.2.10", 1234)), base_url="http://test"
        ) as first,
        AsyncClient(
            transport=ASGITransport(app, client=("192.0.2.11", 1234)), base_url="http://test"
        ) as second,
    ):
        for _ in range(attempt_limit):
            response = await first.post(
                LOGIN, data={"username": credential, "password": "pass"}
            )
            assert response.status_code == status.HTTP_200_OK

        authenticate.assert_awaited_with(credential, "pass")
        limited = await second.post(LOGIN, data={"username": equivalent, "password": "pass"})
        assert limited.status_code == status.HTTP_429_TOO_MANY_REQUESTS
        assert int(limited.headers["Retry-After"]) > 0
        assert authenticate.await_count == attempt_limit

        response = await second.post(
            LOGIN, data={"username": "other@example.com", "password": "pass"}
        )
        assert response.status_code == status.HTTP_200_OK


async def test_login_rejects_malformed_credential(login_app):
    app, authenticate = login_app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        with pytest.raises(UnauthorizedError):
            await client.post(LOGIN, data={"username": "bad@@login", "password": "pass"})
    authenticate.assert_not_awaited()


async def test_login_limits_client_ip_through_trusted_proxy(login_app, monkeypatch):
    app, authenticate = login_app
    attempt_limit = 30
    monkeypatch.setattr(settings.app, "trusted_proxy_host", "localhost")
    async with (
        AsyncClient(
            transport=ASGITransport(app, client=("127.0.0.1", 1234)), base_url="http://test"
        ) as proxy,
        AsyncClient(
            transport=ASGITransport(app, client=("192.0.2.12", 1234)), base_url="http://test"
        ) as direct,
    ):
        for index in range(attempt_limit):
            response = await proxy.post(
                LOGIN,
                data={"username": f"user{index}@example.com", "password": "pass"},
                headers={"X-Real-IP": "192.0.2.20"},
            )
            assert response.status_code == status.HTTP_200_OK

        form = {"username": "other@example.com", "password": "pass"}
        limited = await proxy.post(LOGIN, data=form, headers={"X-Real-IP": "192.0.2.20"})
        assert limited.status_code == status.HTTP_429_TOO_MANY_REQUESTS
        assert authenticate.await_count == attempt_limit

        from_another_ip = await proxy.post(LOGIN, data=form, headers={"X-Real-IP": "192.0.2.21"})
        assert from_another_ip.status_code == status.HTTP_200_OK

        from_direct_client = await direct.post(
            LOGIN, data=form, headers={"X-Real-IP": "192.0.2.20"}
        )
        assert from_direct_client.status_code == status.HTTP_200_OK
