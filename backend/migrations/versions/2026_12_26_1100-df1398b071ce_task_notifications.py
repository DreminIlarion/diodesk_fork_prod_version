"""Task notification preferences."""
from alembic import op

revision = "df1398b071ce"
down_revision = "cc39d6afe791"
branch_labels = None
depends_on = None

KINDS = ('TASK_ASSIGNED', 'TASK_REVIEW_REQUESTED', 'TASK_APPROVED', 'TASK_RETURNED', 'TASK_TESTING')


def upgrade():
    for kind in KINDS:
        op.execute(f"ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS '{kind}'")


def downgrade():
    # Postgres cannot remove individual enum labels. Keep unused labels for re-upgrade.
    for table in ("user_preferences", "notifications"):
        op.execute(f"DELETE FROM {table} WHERE notification_type::text LIKE 'TASK_%'")
