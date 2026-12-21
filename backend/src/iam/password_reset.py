import asyncio
import secrets
from datetime import timedelta
from hashlib import sha256
from uuid import UUID

from aiosmtplib.errors import SMTPException
from ddf.application.events import serialize_event
from ddf.application.outbox import OutboxMessage, OutboxStore
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.settings import settings, timezone
from src.shared.domain.exceptions import AppError
from src.shared.infra.mail import MailSender
from src.shared.utils.time import current_datetime

from .domain.events import PasswordChanged, PasswordResetRequested
from .infra.models import PasswordResetOrm, UserOrm
from .security import hash_password_async

RESET_LIFETIME = timedelta(minutes=30)


class InvalidResetToken(AppError):
    status_code = 400
    error_code = "INVALID_RESET_TOKEN"
    public_message = "Ссылка недействительна или срок её действия истёк. Запросите новую."


def token_digest(token: str) -> str:
    return sha256(token.encode()).hexdigest()


class PasswordResetService:
    def __init__(self, session: AsyncSession, outbox: OutboxStore, mail: MailSender) -> None:
        self.session = session
        self.outbox = outbox
        self.mail = mail

    async def _enqueue(self, event: PasswordResetRequested | PasswordChanged) -> None:
        message = OutboxMessage(
            id=event.event_id,
            type=event.event_type,
            occurred_on=event.occurred_on,
            payload=serialize_event(event),
        )
        await self.outbox.save_all([message])

    async def request(self, email: str) -> None:
        # Defer account lookup so even the response time is independent of account existence.
        await self._enqueue(PasswordResetRequested(email=email))
        await self.session.commit()

    async def send_link(self, event: PasswordResetRequested) -> None:
        expires_at = event.occurred_on + RESET_LIFETIME
        if expires_at <= current_datetime():
            return

        # Serialize issuance and redemption in the same order: user, then reset.
        user = await self.session.scalar(
            select(UserOrm)
            .where(
                UserOrm.email == event.email,
                UserOrm.is_active.is_(True),
                UserOrm.created_at <= event.occurred_on,
            )
            .with_for_update()
        )
        if user is None:
            return
        latest = await self.session.scalar(
            select(PasswordResetOrm)
            .where(PasswordResetOrm.user_id == user.id)
            .order_by(PasswordResetOrm.created_at.desc())
            .limit(1)
            .with_for_update()
        )
        if latest is not None and latest.id != event.event_id:
            # A delayed delivery must never supersede a newer request or a completed reset.
            if latest.created_at >= event.occurred_on or (
                latest.used_at is not None and latest.used_at >= event.occurred_on
            ):
                return
            if latest.used_at is None and latest.revoked_at is None:
                latest.revoked_at = current_datetime()
                await self.session.flush()

        token = secrets.token_urlsafe(32)
        if latest is not None and latest.id == event.event_id:
            if latest.sent_at or latest.used_at or latest.revoked_at:
                return
            # Redelivery after a crash before SMTP acknowledgement.
            latest.token_hash = token_digest(token)
        else:
            self.session.add(
                PasswordResetOrm(
                    id=event.event_id,
                    user_id=user.id,
                    email=user.email,
                    token_hash=token_digest(token),
                    created_at=event.occurred_on,
                    expires_at=expires_at,
                )
            )
        # Persist the link before SMTP can deliver it and release the account lock.
        await self.session.commit()
        reset = await self.session.scalar(
            select(PasswordResetOrm)
            .where(
                PasswordResetOrm.id == event.event_id,
                PasswordResetOrm.token_hash == token_digest(token),
                PasswordResetOrm.revoked_at.is_(None),
                PasswordResetOrm.used_at.is_(None),
                PasswordResetOrm.expires_at > current_datetime(),
            )
            .with_for_update()
        )
        if reset is None:
            return
        url = f"{settings.frontend_url.rstrip('/')}/reset-password#token={token}"
        await self._send(
            reset.email,
            "Восстановление пароля DIO Desk",
            "email/password_reset.html",
            {"reset_url": url, "expires_at": expires_at.astimezone(timezone)},
        )
        reset.sent_at = current_datetime()
        await self.session.commit()

    async def validate(self, token: str) -> UUID:
        user_id = await self.session.scalar(
            select(PasswordResetOrm.user_id)
            .join(UserOrm, UserOrm.id == PasswordResetOrm.user_id)
            .where(
                PasswordResetOrm.token_hash == token_digest(token),
                PasswordResetOrm.expires_at > current_datetime(),
                PasswordResetOrm.revoked_at.is_(None),
                PasswordResetOrm.used_at.is_(None),
                UserOrm.email == PasswordResetOrm.email,
                UserOrm.is_active.is_(True),
            )
        )
        if user_id is None:
            raise InvalidResetToken()
        return user_id

    async def reset(self, token: str, password: str) -> None:
        user_id = await self.validate(token)
        password_hash = await hash_password_async(password)
        user = await self.session.scalar(
            select(UserOrm)
            .where(UserOrm.id == user_id, UserOrm.is_active.is_(True))
            .with_for_update()
        )
        if user is None:
            raise InvalidResetToken()
        # Recheck after hashing and acquiring the lock, including concurrent resends.
        reset = await self.session.scalar(
            select(PasswordResetOrm)
            .where(
                PasswordResetOrm.user_id == user.id,
                PasswordResetOrm.email == user.email,
                PasswordResetOrm.token_hash == token_digest(token),
                PasswordResetOrm.used_at.is_(None),
                PasswordResetOrm.revoked_at.is_(None),
            )
            .with_for_update()
        )
        now = current_datetime()
        if reset is None or reset.expires_at <= now:
            raise InvalidResetToken()
        reset.used_at = now
        user.password_hash = password_hash
        user.updated_at = now
        user.token_version += 1
        await self._enqueue(PasswordChanged(reset_id=reset.id))
        await self.session.commit()

    async def notify_change(self, reset_id: UUID) -> None:
        reset = await self.session.get(PasswordResetOrm, reset_id, with_for_update=True)
        if reset is None or reset.used_at is None or reset.notified_at is not None:
            return
        await self._send(reset.email, "Пароль DIO Desk изменён", "email/password_changed.html", {})
        reset.notified_at = current_datetime()
        await self.session.commit()

    async def _send(self, email: str, subject: str, template: str, context: dict) -> None:
        for delay in (1, 3, None):
            try:
                async with asyncio.timeout(15):
                    await self.mail.send(
                        to=email,
                        subject=subject,
                        template_name=template,
                        context={**context, "support_email": settings.mail.support_email},
                    )
                return
            except (OSError, SMTPException):
                if delay is None:
                    raise
                await asyncio.sleep(delay)
