"""Personal notification preferences by counterparty."""
from alembic import op
import sqlalchemy as sa

revision = "7d8ae9c1b620"
down_revision = "cb904bb4f1a8"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("user_preferences", sa.Column("counterparty_id", sa.Uuid(), nullable=True))
    op.create_foreign_key("fk_pref_company", "user_preferences", "counterparties",
                          ["counterparty_id"], ["id"], ondelete="CASCADE")
    op.drop_constraint("uq_user_notification_type", "user_preferences", type_="unique")
    op.create_unique_constraint("uq_pref_scope", "user_preferences",
                                ["user_id", "notification_type", "counterparty_id"],
                                postgresql_nulls_not_distinct=True)


def downgrade():
    op.execute("DELETE FROM user_preferences WHERE counterparty_id IS NOT NULL")
    op.drop_constraint("uq_pref_scope", "user_preferences", type_="unique")
    op.drop_column("user_preferences", "counterparty_id")
    op.create_unique_constraint("uq_user_notification_type", "user_preferences",
                                ["user_id", "notification_type"])
