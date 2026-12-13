import type { ReactNode } from 'react';
import type { useDetailModel } from '../model/useDetailModel';
import { PriBadge, Ava } from './TaskBadges';
import { getDueTimestamp, overdue, fmtHours, completedLate } from '../lib/taskUtils';

type Detail = ReturnType<typeof useDetailModel>;

function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-2 py-1.5">
      <dt className="text-[var(--text-secondary)]">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{children}</dd>
    </div>
  );
}

function Person({ user }: { user: Detail['assignee'] }) {
  if (!user) return <>Не назначен</>;
  const name = user.full_name || user.username || user.email;
  return (
    <span className="flex items-center justify-end gap-1.5" title={name}>
      <Ava name={name} url={user.avatar_url} sz="xs" />
      <span className="truncate">{name}</span>
    </span>
  );
}

function timestamp(value?: string | null) {
  return value ? new Date(value).toLocaleString('ru-RU', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }) : '—';
}

export function TaskProperties({ model }: { model: Detail }) {
  const { t, stageName, assignee, umap } = model;
  const due = t.due_date && new Date(getDueTimestamp(t.due_date) ?? t.due_date)
    .toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <section className="space-y-3 text-sm text-[var(--text-primary)]">
      <h3 className="text-base font-bold">Детали</h3>
      <dl>
        <Property label="Исполнитель"><Person user={assignee} /></Property>
        {t.reviewer_id && <Property label="Проверяющий"><Person user={umap.get(t.reviewer_id)} /></Property>}
        <Property label="Приоритет"><PriBadge p={t.priority} /></Property>
        <Property label="Срок">
          {due || '—'}
          {due && overdue(t) && <span className="block text-xs text-red-700 dark:text-red-300">Срок истёк</span>}
        </Property>
        {t.stage_id && <Property label="Этап">{stageName ?? 'Привязана'}</Property>}
      </dl>
      <dl className="border-t border-[var(--border-color)] pt-3 tabular-nums">
        <Property label="Сложность">{t.story_points ?? '—'}</Property>
        <Property label="План">{fmtHours(t.estimated_hours)}</Property>
        <Property label="Затрачено">{fmtHours(t.actual_hours)}</Property>
      </dl>
      <dl className="border-t border-[var(--border-color)] pt-3 text-xs tabular-nums">
        <Property label="Создана">{timestamp(t.created_at)}</Property>
        <Property label="Начата">{timestamp(t.started_at)}</Property>
        <Property label="Завершена">
          {timestamp(t.completed_at)}
          {t.completed_at && completedLate(t) && <span className="block text-amber-700 dark:text-amber-300">Позже срока</span>}
        </Property>
      </dl>
    </section>
  );
}
