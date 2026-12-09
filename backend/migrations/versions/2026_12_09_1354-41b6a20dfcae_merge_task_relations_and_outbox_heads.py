"""merge task_relations and outbox heads

Revision ID: 41b6a20dfcae
Revises: a6e48d957c21, da5ae32cf1b5
Create Date: 2026-12-09 13:54:37.152911

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '41b6a20dfcae'
down_revision: Union[str, Sequence[str], None] = ('a6e48d957c21', 'da5ae32cf1b5')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
