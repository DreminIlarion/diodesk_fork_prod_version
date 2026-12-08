"""add outbox_messages

Revision ID: da5ae32cf1b5
Revises: 522d2f8bbee6
Create Date: 2026-12-08 21:47:18.179580

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'da5ae32cf1b5'
down_revision: Union[str, Sequence[str], None] = '522d2f8bbee6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        'outbox_messages',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('type_', sa.String(length=255), nullable=False),
        sa.Column('occurred_on', sa.DateTime(timezone=True), nullable=False),
        sa.Column('payload', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('meta', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('attempts', sa.Integer(), nullable=False),
        sa.Column('available_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('processed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_error', sa.String(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        'ix_outbox_messages_pending',
        'outbox_messages',
        ['available_at', 'id'],
        unique=False,
        postgresql_where=sa.text('processed_at IS NULL AND failed_at IS NULL'),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(
        'ix_outbox_messages_pending',
        table_name='outbox_messages',
        postgresql_where=sa.text('processed_at IS NULL AND failed_at IS NULL'),
    )
    op.drop_table('outbox_messages')
