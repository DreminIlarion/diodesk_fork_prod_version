"""Separate task plan and actual start."""
from alembic import op
import sqlalchemy as sa

revision = "fc219da04471"
down_revision = "df1398b071ce"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("tasks", sa.Column("planned_start", sa.Date(), nullable=True))


def downgrade():
    op.drop_column("tasks", "planned_start")
