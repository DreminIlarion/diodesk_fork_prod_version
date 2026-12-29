from ddf.infra.database.sqlalchemy import Base
from sqlalchemy import BigInteger, Boolean, Column, DateTime, Identity, Index, Table, Text, Uuid

tracking = Table(
    "employee_work_tracking", Base.metadata,
    Column("singleton", Boolean, primary_key=True),
    Column("started_at", DateTime(timezone=True), nullable=False),
)
intervals = Table(
    "employee_work_intervals", Base.metadata,
    Column("id", BigInteger, Identity(), primary_key=True),
    Column("employee_id", Uuid, nullable=False),
    Column("source", Text, nullable=False),
    Column("source_id", Uuid, nullable=False),
    Column("started_at", DateTime(timezone=True), nullable=False),
    Column("ended_at", DateTime(timezone=True)),
)
Index("uq_employee_open_source", intervals.c.source, intervals.c.source_id, unique=True,
      postgresql_where=intervals.c.ended_at.is_(None))
Index("ix_employee_work_period", intervals.c.employee_id, intervals.c.started_at, intervals.c.ended_at)
