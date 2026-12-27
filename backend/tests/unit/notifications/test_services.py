import logging
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from src.notifications.channels import NotificationChannel
from src.notifications.domain.entities import Notification, UserPreference
from src.notifications.domain.exceptions import NotificationSendingFailedError
from src.notifications.domain.vo import ChannelType, NotificationType
from src.notifications.resolvers import ChannelResolver
from src.notifications.services import NotificationService
from src.shared.domain.exceptions import NotFoundError


@pytest.fixture
def mock_session():
    return AsyncMock(spec=AsyncSession)


@pytest.fixture
def email_channel():
    channel = AsyncMock(spec=NotificationChannel)
    channel.channel_type = ChannelType.EMAIL
    return channel


@pytest.fixture
def in_app_channel():
    channel = AsyncMock(spec=NotificationChannel)
    channel.channel_type = ChannelType.IN_APP
    return channel


@pytest.fixture
def channel_resolver(fake_preference_repo, email_channel, in_app_channel):
    return ChannelResolver(fake_preference_repo, email_channel, in_app_channel)


@pytest.fixture
def notification_service(mock_session, fake_notification_repo, channel_resolver):
    return NotificationService(mock_session, fake_notification_repo, channel_resolver)


@pytest.fixture
def notification():
    return Notification(
        user_id=uuid4(),
        title="Test",
        message="Test message",
        type=NotificationType.TICKET_ASSIGNED,
    )


class TestNotificationServiceNotify:
    """
    Тесты для метода отправляющего уведомления в нужные каналы
    """

    @pytest.mark.asyncio
    async def test_notify_creates_and_sends_success(
            self,
            mock_session,
            notification,
            notification_service,
            fake_notification_repo,
            email_channel,
            in_app_channel,
    ):
        await notification_service.channel_resolver.preference_repo.create(
            UserPreference(user_id=notification.user_id, notification_type=notification.type,
                           enabled_channels=set(ChannelType)))
        await notification_service.notify(notification)

        mock_session.commit.assert_awaited_once()

        created_notification = await fake_notification_repo.read(notification.id)

        assert created_notification is not None
        assert created_notification.title == notification.title

        email_channel.send.assert_awaited_once_with(notification)
        in_app_channel.send.assert_awaited_once_with(notification)

    @pytest.mark.asyncio
    async def test_notify_continues_sending_after_failure(
            self, notification, notification_service, email_channel, in_app_channel
    ):
        email_channel.send.side_effect = NotificationSendingFailedError("Fail 1")

        await notification_service.channel_resolver.preference_repo.create(
            UserPreference(user_id=notification.user_id, notification_type=notification.type,
                           enabled_channels=set(ChannelType)))
        await notification_service.notify(notification)

        email_channel.send.assert_awaited_once_with(notification)
        in_app_channel.send.assert_awaited_once_with(notification)


class TestNotificationServiceMarkAsRead:
    """
    Тесты для пометить как прочитанное
    """

    @pytest.mark.asyncio
    async def test_mark_as_read_updates_unread_notification(
            self, notification, mock_session, notification_service, fake_notification_repo
    ):
        await fake_notification_repo.create(notification)

        result = await notification_service.mark_as_read(notification.id, read_by=notification.user_id)
        assert result.id == notification.id and result.read

        updated_notification = await fake_notification_repo.read(notification.id)

        assert updated_notification.read is True

        mock_session.commit.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_mark_as_read_does_nothing_if_already_read(
            self,
            notification,
            mock_session,
            notification_service,
            fake_notification_repo,
            caplog
    ):
        notification = Notification(
            user_id=uuid4(),
            title="Test",
            message="Test message",
            type=NotificationType.TICKET_ASSIGNED,
            read=True,
        )
        await fake_notification_repo.create(notification)

        with caplog.at_level(logging.WARNING):
            result = await notification_service.mark_as_read(notification.id, read_by=notification.user_id)

        assert result.id == notification.id and result.read
        mock_session.commit.assert_not_awaited()
        assert f"Notification with ID {notification.id} already marked as read" in caplog.text

    @pytest.mark.asyncio
    async def test_mark_as_read_raises_not_found_error_when_notification_missing(
            self, notification_service, notification
    ):
        with pytest.raises(
                NotFoundError, match=f"Notification with ID {notification.id} not found"
        ):
            await notification_service.mark_as_read(notification.id, read_by=notification.user_id)

    @pytest.mark.asyncio
    async def test_mark_all_reads_only_current_user_notifications(
            self, notification_service, fake_notification_repo, mock_session
    ):
        owner, other = uuid4(), uuid4()
        for user_id in [owner] * 101 + [other]:
            await fake_notification_repo.create(Notification(
                user_id=user_id, title="Test", message="Test", type=NotificationType.SYSTEM,
            ))

        await notification_service.mark_all_as_read(owner)

        assert await fake_notification_repo.get_unread_count(owner) == 0
        assert await fake_notification_repo.get_unread_count(other) == 1
        mock_session.commit.assert_awaited_once()


@pytest.mark.asyncio
@pytest.mark.parametrize("channels", [set(), {ChannelType.EMAIL}, {ChannelType.IN_APP}, set(ChannelType)])
async def test_channel_isolation(notification_service, notification, fake_notification_repo,
                                 fake_preference_repo, email_channel, in_app_channel, channels):
    company = uuid4()
    for scope, enabled in [(None, set(ChannelType)), (company, channels)]:
        await fake_preference_repo.create(UserPreference(
            user_id=notification.user_id, notification_type=notification.type,
            counterparty_id=scope, enabled_channels=enabled))
    await notification_service.notify(notification, company)
    saved = await fake_notification_repo.read(notification.id)
    assert (saved is not None) == (ChannelType.IN_APP in channels)
    assert in_app_channel.send.await_count == int(ChannelType.IN_APP in channels)
    assert email_channel.send.await_count == int(ChannelType.EMAIL in channels)
    resolver = notification_service.channel_resolver
    assert len(await resolver.resolve(notification.user_id, notification.type, uuid4())) == 2
    assert await resolver.resolve(uuid4(), notification.type, company) == [in_app_channel]


@pytest.mark.asyncio
async def test_public_chat_and_status_exclude_actor_and_private_notes():
    from types import SimpleNamespace
    from src.notifications.infra.handlers import on_comment_added, on_ticket_status_changed
    from src.tickets.domain.vo import CommentType, TicketStatus

    ticket = SimpleNamespace(id=uuid4(), counterparty_id=uuid4(), number="QA-26-00000001",
                             title="Test", deleted_at=None, reporter_id=uuid4(), assignee_id=uuid4())
    service = AsyncMock()
    service.session.get.return_value = ticket
    event = SimpleNamespace(ticket_id=ticket.id, author_id=ticket.reporter_id, comment_id=uuid4(),
                            is_public=False, comment_type=CommentType.INTERNAL)
    await on_comment_added(event, service)
    service.notify.assert_not_awaited()
    event.is_public = True
    event.comment_type = CommentType.PUBLIC
    await on_comment_added(event, service)
    msg, company = service.notify.await_args.args
    assert company == ticket.counterparty_id and msg.user_id == ticket.assignee_id
    assert msg.type == NotificationType.COMMENT_ADDED
    service.notify.reset_mock()
    await on_ticket_status_changed(SimpleNamespace(
        ticket_id=ticket.id, number=ticket.number, changed_by=ticket.assignee_id,
        old_status=TicketStatus.NEW, new_status=TicketStatus.OPEN,
    ), service)
    service.notify.assert_awaited_once()
    msg, company = service.notify.await_args.args
    assert company == ticket.counterparty_id and msg.user_id == ticket.reporter_id
    assert msg.type == NotificationType.TICKET_STATUS_CHANGED
