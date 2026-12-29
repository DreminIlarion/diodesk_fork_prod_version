"""Keep ticket work time independently of activity log retention."""
import json
from itertools import groupby

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "a41e7cb36d29"
down_revision = "fc219da04471"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("tickets", sa.Column("working_since", sa.DateTime(timezone=True)))
    op.add_column("tickets", sa.Column("first_worked_at", sa.DateTime(timezone=True)))
    op.add_column("tickets", sa.Column("work_seconds", sa.Float(), nullable=False, server_default="0"))
    op.add_column("tickets", sa.Column("work_partial", sa.Boolean(), nullable=False, server_default="false"))
    op.add_column("tickets", sa.Column("work_by_assignee", JSONB(), nullable=False, server_default="{}"))
    db = op.get_bind()
    cutoff = db.scalar(sa.text("select clock_timestamp()"))
    logs = db.execute(sa.text("""
        SELECT t.id, t.status::text AS status, t.deleted_at, t.assignee_id,
               l.action, l.occurred_on, l.changes
        FROM tickets t LEFT JOIN activity_logs l ON l.aggregate_id=t.id
          AND l.aggregate_type='ticket' AND l.action IN ('ticket.assigned','ticket.status_changed')
        ORDER BY t.id, l.occurred_on, l.id
    """)).mappings()
    save = sa.text("""
        UPDATE tickets SET working_since=:running, first_worked_at=:first,
        work_seconds=:seconds, work_partial=:partial, work_by_assignee=CAST(:people AS jsonb)
        WHERE id=:id
    """)
    batch = []
    for key, events in groupby(logs, lambda row: row["id"]):
        first = running = owner = None
        seconds = 0.0
        people = {}
        partial = False
        for row in events:
            if not row["action"]:
                continue
            at, change = row["occurred_on"], row["changes"]
            assignment = row["action"] == "ticket.assigned"
            if running is not None:
                if not assignment and change.get("old_status") != "in_progress":
                    partial = True
                else:
                    delta = max(0, (at - running).total_seconds())
                    seconds += delta
                    if owner:
                        people[owner] = people.get(owner, 0) + delta
                running = at if assignment else None
            elif not assignment and change.get("old_status") == "in_progress":
                partial = True
            if assignment:
                owner = change.get("new_assignee")
            elif change.get("new_status") == "in_progress":
                first = first or at
                running = at
        if row["status"].lower() == "in_progress" and not row["deleted_at"]:
            if running is None or str(row["assignee_id"] or "") != (owner or ""):
                partial = True
                if running is not None:
                    seconds += max(0, (cutoff - running).total_seconds())
                running = cutoff
        else:
            if running and row["deleted_at"]:
                seconds += max(0, (row["deleted_at"] - running).total_seconds())
            elif running:
                partial = True
            running = None
        if not first and row["status"].lower() in ("paused", "resolved", "closed", "waiting"):
            partial = True
        if first or partial:
            batch.append(dict(id=key, running=running, first=first, seconds=seconds,
                              partial=partial, people=json.dumps(people)))
        if len(batch) >= 500:
            db.execute(save, batch)
            batch.clear()
    if batch:
        db.execute(save, batch)


def downgrade():
    for column in ("work_by_assignee", "work_partial", "work_seconds", "first_worked_at", "working_since"):
        op.drop_column("tickets", column)
