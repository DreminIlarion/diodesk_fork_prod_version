from datetime import datetime, timedelta, timezone
from pathlib import Path
from runpy import run_path
from types import SimpleNamespace
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import text

from src.employee_work.api import employee_work
from src.employee_work.intervals import summarize
from src.iam.domain.exceptions import PermissionDeniedError


def test_overlaps():
    start = datetime(2026, 12, 1, 18, tzinfo=timezone.utc)
    def at(minutes):
        return start + timedelta(minutes=minutes)
    rows = summarize([
        (at(-10), at(50)), (at(40), at(80)), (at(47), at(70)),
        (at(90), None), (at(120), None)
    ], start, at(120), ZoneInfo("Asia/Yekaterinburg"))
    assert [r["seconds"] for r in rows] == [3600, 3000]
    assert [r["parallel_seconds"] for r in rows] == [1200, 600]


@pytest.mark.asyncio
async def test_tracking(session):
    migration = run_path(str(next(Path("migrations/versions").glob("*e37b934a10d2*"))))
    conn = await session.connection()
    # Isolate all test tables and the trigger from application tables.
    schema = "work_" + uuid4().hex
    await session.execute(text(f"CREATE SCHEMA {schema}"))
    await session.execute(text(f"SET LOCAL search_path TO {schema}"))
    person, other = uuid4(), uuid4()
    for table in ("tasks", "tickets"):
        await session.execute(text(f"""CREATE TABLE {table}(
            id uuid PRIMARY KEY, assignee_id uuid, status text, deleted_at timestamptz,
            working_since timestamptz, actual_hours float default 3.5, number text, title text, project_id uuid)"""))
    await session.execute(text("INSERT INTO tasks VALUES (:id,:person,'IN_PROGRESS')"),
                          {"id":uuid4(),"person":person})
    def migrate(sync):
        with Operations.context(MigrationContext.configure(sync)):
            migration["upgrade"]()
    await conn.run_sync(migrate)
    async def opened():
        return (await session.execute(text(
            "SELECT employee_id FROM employee_work_intervals WHERE ended_at IS NULL"
        ))).scalars().all()
    assert await opened() == [person]
    await session.execute(text("INSERT INTO tickets VALUES (:id,:person,'in_progress')"),
                          {"id":uuid4(),"person":person})
    assert await opened() == [person, person]
    await session.execute(text("UPDATE tasks SET status=status"))
    await session.execute(text("UPDATE tasks SET assignee_id=:id"), {"id":other})
    assert set(await opened()) == {person,other}
    async with session.begin_nested() as sp:
        await session.execute(text("DELETE FROM tasks"))
        assert await opened() == [person]
        await sp.rollback()
    assert set(await opened()) == {person,other}
    await session.execute(text("UPDATE tickets SET deleted_at=now()"))
    await session.execute(text("UPDATE tasks SET status='PAUSED'"))
    assert not await opened()
    assert await session.scalar(text("SELECT count(*) FROM employee_work_intervals")) == 3
    assert await session.scalar(text("SELECT actual_hours FROM tasks")) == 3.5
    agent = SimpleNamespace(id=person, has_any_role=lambda _: False)
    with pytest.raises(PermissionDeniedError):
        await employee_work(session, agent, team=True)
    report = await employee_work(session, agent)
    person_row, = report["people"]
    assert person_row["employee_id"] == person
    assert len(person_row["cards"]) == 2
    assert 0 < person_row["parallel_seconds"] <= person_row["seconds"]
    assert sum(c["seconds"] for c in person_row["cards"]) > person_row["seconds"]
    manager = SimpleNamespace(id=person, has_any_role=lambda _: True)
    team = await employee_work(session, manager, team=True)
    assert {p["employee_id"] for p in team["people"]} == {person, other}
    await session.rollback()
