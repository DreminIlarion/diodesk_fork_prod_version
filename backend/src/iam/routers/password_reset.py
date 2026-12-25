from typing import Annotated

from datetime import timedelta
from hashlib import sha256

from ddf.ratelimit.fastapi import rate_limit
from ddf.ratelimit.models import SlidingWindowPolicy
from fastapi import APIRouter, Depends, status
from faststream.rabbit import RabbitQueue, RabbitRouter
from pydantic import BaseModel, EmailStr, Field

from src.shared.dependencies import SessionDep
from src.shared.infra.mail import SmtpMailSender

from ..dependencies import OutboxDep, get_mail_sender
from ..domain.events import PasswordChanged, PasswordResetRequested
from ..password_reset import PasswordResetService
from .auth import login_ip

router = APIRouter(prefix="/auth", tags=["Авторизация"])
broker_router = RabbitRouter()


class ForgotPassword(BaseModel):
    email: EmailStr


class ResetLink(BaseModel):
    token: str = Field(min_length=1, max_length=128, repr=False)


class ResetPassword(ResetLink):
    password: str = Field(min_length=6, max_length=30, repr=False)


def get_reset_service(
    session: SessionDep,
    outbox: OutboxDep,
    mail: Annotated[SmtpMailSender, Depends(get_mail_sender)],
) -> PasswordResetService:
    return PasswordResetService(session, outbox, mail)


ResetServiceDep = Annotated[PasswordResetService, Depends(get_reset_service)]


def reset_email(data: ForgotPassword) -> str:
    return sha256(data.email.casefold().encode()).hexdigest()


request_limits = [
    Depends(
        rate_limit(
            "auth:forgot:ip",
            SlidingWindowPolicy(limit=30, window=timedelta(hours=1)),
            identity=login_ip,
        )
    ),
    Depends(
        rate_limit(
            "auth:forgot:cooldown",
            SlidingWindowPolicy(limit=1, window=timedelta(minutes=1)),
            identity=reset_email,
        )
    ),
    Depends(
        rate_limit(
            "auth:forgot:email",
            SlidingWindowPolicy(limit=3, window=timedelta(hours=1)),
            identity=reset_email,
        )
    ),
]
reset_limits = [
    Depends(
        rate_limit(
            "auth:reset:ip",
            SlidingWindowPolicy(limit=60, window=timedelta(minutes=1)),
            identity=login_ip,
        )
    )
]


@router.post(
    "/forgot-password",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=request_limits,
    summary="Запросить письмо для восстановления доступа",
)
async def forgot_password(data: ForgotPassword, service: ResetServiceDep) -> None:
    await service.request(data.email)


@router.post(
    "/reset-password/validate",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=reset_limits,
    summary="Проверить ссылку без изменения пароля",
)
async def validate_link(data: ResetLink, service: ResetServiceDep) -> None:
    await service.validate(data.token)


@router.post(
    "/reset-password",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=reset_limits,
    summary="Задать новый пароль и завершить прежние сеансы",
)
async def reset_password(data: ResetPassword, service: ResetServiceDep) -> None:
    await service.reset(data.token, data.password)


@broker_router.subscriber(queue=RabbitQueue(PasswordResetRequested.event_type, durable=True))
async def send_link(event: PasswordResetRequested, service: ResetServiceDep) -> None:
    await service.send_link(event)


@broker_router.subscriber(queue=RabbitQueue(PasswordChanged.event_type, durable=True))
async def notify_change(event: PasswordChanged, service: ResetServiceDep) -> None:
    await service.notify_change(event.reset_id)
