from collections import defaultdict
from datetime import date, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import text

from src.core.settings import TIMEZONE
from src.iam.dependencies import CurrentSubjectDep
from src.iam.domain.exceptions import PermissionDeniedError
from src.iam.domain.vo import UserRole
from src.shared.dependencies import SessionDep

from .intervals import midnight, summarize


async def employee_work(
    session: SessionDep, current_subject: CurrentSubjectDep,
    project_id: UUID | None = None, team: bool = False, start: date | None = None, end: date | None = None,
):
    if team and not current_subject.has_any_role(
        [UserRole.ADMIN, UserRole.SUPPORT_MANAGER]
    ):
        raise PermissionDeniedError("Нет доступа к времени другого сотрудника")

    tz = ZoneInfo(TIMEZONE)
    now, since = (await session.execute(text(
        "SELECT clock_timestamp(), started_at FROM employee_work_tracking WHERE singleton"
    ))).one()
    today = now.astimezone(tz).date()
    last = end or today
    first = start or last - timedelta(days=6)
    if last > today or first > last or (last-first).days >= 93 or first.year < 1970:
        raise HTTPException(422, "Выберите до 93 дней включительно, без будущих дат")
    left = midnight(first, tz)
    right = min(now, midnight(last + timedelta(days=1), tz))
    query = text("""
        SELECT w.employee_id, w.started_at, w.ended_at, w.source, w.source_id,
               COALESCE(t.number, r.number) AS number,
               COALESCE(t.title, r.title) AS title
        FROM employee_work_intervals w
        LEFT JOIN tasks t ON w.source='tasks' AND t.id=w.source_id AND t.deleted_at IS NULL
        LEFT JOIN tickets r ON w.source='tickets' AND r.id=w.source_id AND r.deleted_at IS NULL
        WHERE (:team OR w.employee_id = :employee) AND w.started_at < :right
          AND (w.ended_at IS NULL OR w.ended_at > :left)
          AND (CAST(:project AS uuid) IS NULL OR COALESCE(t.project_id,r.project_id) = :project)
    """)
    records = await session.execute(query, {
        "employee": current_subject.id, "team": team, "project": project_id,
        "left": left, "right": right,
    })
    grouped = defaultdict(list)
    for row in records.mappings():
        grouped[row["employee_id"]].append(row)
    people = []
    for employee, rows in grouped.items():
        days = summarize(((r["started_at"], r["ended_at"]) for r in rows), left, right, tz)
        cards = {}
        for row in rows:
            key = row["source"], row["source_id"]
            card = cards.setdefault(key, {
                "kind": row["source"], "id": row["source_id"], "number": row["number"],
                "title": row["title"], "seconds": 0.0, "running": False,
            })
            card["running"] |= row["ended_at"] is None and last == today
            duration = min(row["ended_at"] or right, right) - max(row["started_at"], left)
            card["seconds"] += max(0, duration.total_seconds())
        people.append({
            "employee_id": employee,
            "seconds": sum(day["seconds"] for day in days),
            "parallel_seconds": sum(day["parallel_seconds"] for day in days),
            "cards": sorted(cards.values(), key=lambda c: -c["seconds"]),
        })
    return {
        "as_of": now, "timezone": TIMEZONE, "tracking_since": since,
        "start": first, "end": last, "people": sorted(people, key=lambda p: -p["seconds"]),
    }
