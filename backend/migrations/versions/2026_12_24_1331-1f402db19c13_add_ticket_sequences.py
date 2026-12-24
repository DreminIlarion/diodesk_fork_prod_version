"""add ticket sequences

Revision ID: 1f402db19c13
Revises: 41b6a20dfcae
Create Date: 2026-12-24 13:31:18.475802

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '1f402db19c13'
down_revision: Union[str, Sequence[str], None] = '41b6a20dfcae'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "ticket_sequences",
        sa.Column("prefix", sa.String(length=10), primary_key=True),
        sa.Column("last_number", sa.Integer(), nullable=False),
    )
    # Keep numbering continuous across years, including archived tickets.
    op.execute(
        """
        INSERT INTO ticket_sequences (prefix, last_number)
        SELECT split_part(number, '-', 1),
               MAX(CAST(split_part(number, '-', 3) AS INTEGER))
        FROM tickets
        WHERE number ~ '^[A-Z0-9]{1,10}-[0-9]{2}-[0-9]{8}$'
        GROUP BY split_part(number, '-', 1)
        """
    )


def downgrade() -> None:
    op.drop_table("ticket_sequences")
