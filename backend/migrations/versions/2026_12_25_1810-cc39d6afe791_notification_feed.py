"""Index notification feeds by counterparty."""
from alembic import op

revision = "cc39d6afe791"
down_revision = "7d8ae9c1b620"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        UPDATE notifications n
        SET data = n.data || jsonb_build_object('counterparty_id', t.counterparty_id)
        FROM tickets t
        WHERE n.data->>'ticket_id' = t.id::text AND t.counterparty_id IS NOT NULL
          AND NOT (n.data ? 'counterparty_id')
    """)
    op.execute("""CREATE INDEX ix_notifications_user_company
                  ON notifications (user_id, (data->>'counterparty_id'), created_at DESC)""")


def downgrade():
    op.drop_index("ix_notifications_user_company", table_name="notifications")
