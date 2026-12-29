"""Union of half-open working intervals, split at local midnight."""
from collections import defaultdict
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo


def midnight(day: date, tz: ZoneInfo) -> datetime:
    return datetime.combine(day, time.min, tz).astimezone(timezone.utc)


def summarize(intervals, start: datetime, end: datetime, tz: ZoneInfo):
    events = defaultdict(int)
    for begin, finish in intervals:
        left = max(begin, start)
        right = min(finish or end, end)
        if left < right:
            events[left] += 1
            events[right] -= 1
    days = {}
    day = start.astimezone(tz).date()
    while midnight(day, tz) < end:
        events[midnight(day, tz)] += 0
        days[day] = {"day": day, "seconds": 0.0, "parallel_seconds": 0.0}
        day += timedelta(days=1)
    previous = start
    active = 0
    for stamp, change in sorted(events.items()):
        if active:
            bucket = days[previous.astimezone(tz).date()]
            seconds = (stamp - previous).total_seconds()
            bucket["seconds"] += seconds
            if active > 1:
                bucket["parallel_seconds"] += seconds
        previous = stamp
        active += change
    return list(days.values())
