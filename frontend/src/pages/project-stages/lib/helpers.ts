import type { ProjectStageResponse } from '@/entities/types';
import { type EffectiveStatus, type StageForm, type StagePayload, type RoadmapGroup,
  type GraphCol } from '../model/types';

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */
export const parseDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDate = (value?: string | null) => {
  const date = parseDate(value);
  return date ? date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
};

export const formatShort = (value?: string | null) => {
  const date = parseDate(value);
  return date ? date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) : '—';
};

export const formatDateTime = (value?: string | null) => {
  const date = parseDate(value);
  return date ? date.toLocaleString('ru-RU', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }) : '—';
};

export const daysBetween = (a: Date, b: Date) =>
  Math.round((b.getTime() - a.getTime()) / 86400000);

/**
 * Количество рабочих (будних) дней между датами включительно.
 * Учитываются только пн–пт. Праздники не учитываются.
 * Если `end < start` — возвращает 0.
 */
export const countWorkdays = (start: Date, end: Date): number => {
  if (end < start) return 0;

  let count = 0;
  const current = new Date(start);
  current.setHours(0, 0, 0, 0);

  const last = new Date(end);
  last.setHours(0, 0, 0, 0);

  while (current <= last) {
    const day = current.getDay(); // 0 = вс, 6 = сб
    if (day !== 0 && day !== 6) count++;
    current.setDate(current.getDate() + 1);
  }

  return count;
};

/** Рабочих дней по этапу: из плановых дат (пн–пт). */
export const stageWorkdays = (stage: ProjectStageResponse): number | null => {
  const s = parseDate(stage.planned_start);
  const e = parseDate(stage.planned_end);
  return s && e ? countWorkdays(s, e) : null;
};

export const sortStages = (stages: ProjectStageResponse[]) =>
  [...stages].sort((a, b) =>
    a.execution_order - b.execution_order || a.name.localeCompare(b.name, 'ru'),
  );

export const effectiveStatus = (stage: ProjectStageResponse): EffectiveStatus =>
  stage.is_overdue && stage.status !== 'completed' && stage.status !== 'skipped'
    ? 'overdue' : stage.status;

export const actualEnd = (stage: ProjectStageResponse): Date | null => {
  if (stage.completed_at) return parseDate(stage.completed_at);
  if (stage.status === 'active' || stage.status === 'on_hold') return new Date();
  return null;
};

export const isOverPlan = (stage: ProjectStageResponse) => {
  const planned = parseDate(stage.planned_end);
  const actual = actualEnd(stage);
  if (!planned || !actual) return false;
  return actual > planned;
};

export const overrunDays = (stage: ProjectStageResponse) => {
  const planned = parseDate(stage.planned_end);
  const actual = actualEnd(stage);
  return planned && actual && actual > planned ? daysBetween(planned, actual) : 0;
};

export const getInitials = (name?: string | null) => {
  if (!name?.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2)).toUpperCase();
};

export const shortName = (name?: string | null) => {
  if (!name) return '—';
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  return `${parts[0]} ${parts.slice(1).map(p => `${p[0]}.`).join('')}`;
};

const stagesOverlap = (a: ProjectStageResponse, b: ProjectStageResponse) => {
  const as = parseDate(a.planned_start), ae = parseDate(a.planned_end);
  const bs = parseDate(b.planned_start), be = parseDate(b.planned_end);
  return !!(as && ae && bs && be && as <= be && bs <= ae);
};

export const emptyForm = (order: number): StageForm => ({
  name: '', order: String(order), status: 'planned', responsible_id: '',
  planned_start: '', planned_end: '', planned_duration_days: '',
  description: '', completion_criteria: [],
});

export const stageToForm = (stage: ProjectStageResponse): StageForm => ({
  name: stage.name,
  order: String(stage.execution_order),
  status: stage.status,
  responsible_id: stage.responsible_id ?? '',
  planned_start: stage.planned_start ?? '',
  planned_end: stage.planned_end ?? '',
  planned_duration_days: '',
  description: stage.description ?? '',
  completion_criteria: [...stage.completion_criteria],
});

export const formToPayload = (form: StageForm): StagePayload => ({
  name: form.name.trim(),
  order: Math.max(1, Number(form.order) || 1),
  status: form.status,
  responsible_id: form.responsible_id || null,
  planned_start: form.planned_start || null,
  planned_end: form.planned_end || null,
  planned_duration_days: null,
  description: form.description.trim() || null,
  completion_criteria: form.completion_criteria.map(c => c.trim()).filter(Boolean),
});

function buildRoadmapGroups(stages: ProjectStageResponse[]): RoadmapGroup[] {
  const ordered = sortStages(stages);
  const groups: RoadmapGroup[] = [];

  for (const stage of ordered) {
    const start = parseDate(stage.planned_start);
    const end = parseDate(stage.planned_end);

    if (!start || !end) {
      groups.push([stage]);
      continue;
    }

    let added = false;

    for (const group of groups) {
      if (group.some(s => !s.planned_start || !s.planned_end)) continue;

      const starts = group.map(s => parseDate(s.planned_start)!.getTime());
      const ends = group.map(s => parseDate(s.planned_end)!.getTime());

      const commonStart = Math.max(...starts);
      const commonEnd = Math.min(...ends);

      if (start.getTime() <= commonEnd && end.getTime() >= commonStart) {
        group.push(stage);
        added = true;
        break;
      }
    }

    if (!added) groups.push([stage]);
  }

  return groups;
}

export function buildGraphColumns(stages: ProjectStageResponse[]): GraphCol[] {
  const ordered = sortStages(stages);
  const columns: GraphCol[] = [];
  const placed = new Set<string>();

  for (const stage of ordered) {
    if (placed.has(stage.id)) continue;

    if (stage.status === 'active' || stage.status === 'on_hold') {
      const siblings = ordered.filter(other =>
        !placed.has(other.id) &&
        other.id !== stage.id &&
        (other.status === 'active' || other.status === 'on_hold') &&
        stagesOverlap(stage, other),
      );

      if (siblings.length > 0) {
        const group = [stage, ...siblings];
        group.forEach(item => placed.add(item.id));
        columns.push(group);
        continue;
      }
    }

    placed.add(stage.id);
    columns.push([stage]);
  }

  return columns;
}
