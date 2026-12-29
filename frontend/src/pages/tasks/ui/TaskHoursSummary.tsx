import type { TaskViewItem } from '../model/types';
import { duration, useWorkClock } from './TaskTime';

function elapsed(ms: number) {
  if (ms > 0 && ms < 60000) return '< 1 мин';
  return duration(Math.floor(ms / 60000));
}

export function TaskHoursSummary({ task, adjustment }: {
  task: TaskViewItem;
  adjustment?: number | null;
}) {
  const start = Date.parse(task.working_since || '');
  const running = task.status === 'in_progress' && Number.isFinite(start);
  const now = useWorkClock(running);
  const session = running ? Math.max(0, now - start) : 0;
  const recorded = Math.round(Math.max(0, Number(task.actual_hours) || 0) * 3600000);
  const plan = task.estimated_hours;
  const planned = plan == null || plan === '' ? null : Number(plan);
  return <div className="rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-3 text-sm text-[var(--text-primary)] tabular-nums">
    <dl className="grid grid-cols-2 gap-3">
      <div><dt className="text-[var(--text-secondary)]">План</dt>
        <dd className="text-base font-semibold">{planned == null ? 'Не задан' : elapsed(Math.round(planned * 3600000))}</dd></div>
      <div><dt className="text-[var(--text-secondary)]">По системе</dt>
        <dd className="text-base font-semibold">{elapsed(recorded + session)}</dd></div>
    </dl>
    {running && <p className="mt-2 text-[var(--text-secondary)]">
      Ранее {elapsed(recorded)} · Таймер {elapsed(session)}
    </p>}
    {adjustment != null && Number.isFinite(adjustment) && adjustment >= 0 &&
      <p className="mt-2 font-medium">С корректировкой · {elapsed(Math.round(adjustment * 3600000) + session)}</p>}
  </div>;
}
