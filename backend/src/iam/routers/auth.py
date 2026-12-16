from typing import Annotated

from asyncio import get_running_loop
from contextlib import suppress
from datetime import timedelta
from hashlib import sha256
from ipaddress import ip_address
from socket import SOCK_STREAM, gaierror

from ddf.ratelimit.fastapi import rate_limit
from ddf.ratelimit.models import SlidingWindowPolicy
from fastapi import APIRouter, Depends, Path, Request, status
from fastapi.security import OAuth2PasswordRequestForm

from src.core.settings import settings

from ..dependencies import AuthServiceDep, CurrentUserDep, oauth2_scheme
from ..domain.exceptions import UnauthorizedError
from ..schemas import CurrentUser, LogoutRequest, RefreshToken, Tokens, UserCreate
from ..services import parse_credential

router = APIRouter(prefix="/auth", tags=["Авторизация"])


@router.post(
    path="/register/{token}",
    status_code=status.HTTP_201_CREATED,
    response_model=Tokens,
    summary="Регистрация пользователя по приглашению"
)
async def register(
        token: Annotated[str, Path(..., description="Токен из пригласительного письма")],
        data: UserCreate,
        service: AuthServiceDep,
) -> Tokens:
    return await service.register(token, data)  # ✅ Исправлено!


async def login_ip(request: Request) -> str:
    peer = request.client.host if request.client else "unknown"
    proxy_host = settings.app.trusted_proxy_host
    forwarded_ip = request.headers.get("X-Real-IP")
    if proxy_host and forwarded_ip:
        # Nginx overwrites X-Real-IP with the address of its client.
        with suppress(gaierror, ValueError):
            addresses = await get_running_loop().getaddrinfo(proxy_host, None, type=SOCK_STREAM)
            if any(peer == address[4][0] for address in addresses):
                return str(ip_address(forwarded_ip))
    return peer


def login_credential(form: Annotated[OAuth2PasswordRequestForm, Depends()]) -> str:
    try:
        identifier = parse_credential(form.username)
    except ValueError as exc:
        raise UnauthorizedError("Invalid credentials") from exc
    return sha256(identifier.value.encode()).hexdigest()


login_limits = [
    Depends(
        rate_limit(
            "auth:login:ip",
            SlidingWindowPolicy(limit=30, window=timedelta(minutes=1)),
            identity=login_ip,
        )
    ),
    Depends(
        rate_limit(
            # Preserve existing email counters across deployments.
            "auth:login:email",
            SlidingWindowPolicy(limit=5, window=timedelta(minutes=1)),
            identity=login_credential,
        )
    ),
]


@router.post(
    path="/login",
    status_code=status.HTTP_200_OK,
    response_model=Tokens,
    dependencies=login_limits,
    summary="Войти в учётную запись"
)
async def login(
        form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
        service: AuthServiceDep,
) -> Tokens:
    return await service.authenticate(form_data.username, form_data.password)


@router.post(
    path="/refresh",
    status_code=status.HTTP_200_OK,
    response_model=Tokens,
    summary="Обновить пару токенов"
)
async def refresh(refresh_token: RefreshToken, service: AuthServiceDep) -> Tokens:
    return await service.refresh_tokens(refresh_token)


@router.post(
    path="/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Выйти из аккаунта",
    description="Добавляет токены в черный список."
)
async def logout(
        access_token: Annotated[str, Depends(oauth2_scheme)],
        data: LogoutRequest,
        service: AuthServiceDep
) -> None:
    return await service.logout(access_token, data.refresh_token)


@router.get(
    path="/userinfo",
    response_model=CurrentUser,
    status_code=status.HTTP_200_OK,
    summary="Получить информацию о текущем пользователе",
    description="Информация берётся из payload токена (не запроса к БД)."
)
async def get_userinfo(current_user: CurrentUserDep) -> CurrentUser:
    return current_user
