import { type TaskViewItem, type TaskViewColumn, type TaskTag } from '../model/types';

/* ───────────────── helpers ───────────────── */
export const ini = (n?: string | null) =>
  n ? n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() : '?';

export const getDueTimestamp = (dueDate?: string | null): number | null => {
  if (!dueDate) return null;

  // date без времени трактуем как конец указанного дня,
  // а не 00:00 этого дня.
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    const [year, month, day] = dueDate.split('-').map(Number);

    return new Date(
      year,
      month - 1,
      day,
      23,
      59,
      59,
      999,
    ).getTime();
  }

  const timestamp = new Date(dueDate).getTime();

  return Number.isFinite(timestamp)
    ? timestamp
    : null;
};

export const completedLate = (t: TaskViewItem) => {
  if (!t.completed_at) return false;

  const dueAt = getDueTimestamp(t.due_date);
  if (dueAt == null) return false;

  const completedAt = new Date(t.completed_at).getTime();

  return (
    Number.isFinite(completedAt) &&
    completedAt > dueAt
  );
};

export const overdue = (t: TaskViewItem) => {
  if (
    t.status === 'done' ||
    t.status === 'cancelled'
  ) {
    return false;
  }

  const dueAt = getDueTimestamp(t.due_date);

  return dueAt != null && Date.now() > dueAt;
};

const fmtDue = (d: string) => {
  const dueAt = getDueTimestamp(d);

  if (dueAt == null) {
    return '—';
  }

  const now = new Date();

  const todayEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  ).getTime();

  const diff = Math.ceil(
    (dueAt - todayEnd) / 86400000,
  );

  if (diff < 0) {
    return `${-diff} дн. просрочено`;
  }

  if (diff === 0) {
    return 'Сегодня';
  }

  if (diff === 1) {
    return 'Завтра';
  }

  return new Date(dueAt).toLocaleDateString(
    'ru-RU',
    {
      day: 'numeric',
      month: 'short',
    },
  );
};

export const fmtTaskDue = (t: TaskViewItem) => {
  if (!t.due_date) return '—';

  if (t.status === 'done') {
    if (completedLate(t)) {
      return 'Завершена с опозданием';
    }

    return new Date(
      getDueTimestamp(t.due_date) ?? t.due_date,
    ).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
    });
  }

  return fmtDue(t.due_date);
};

export const apiErr = (e: any) =>
  e?.response?.data?.error?.public_message ??
  e?.response?.data?.error?.message ??
  e?.response?.data?.detail?.[0]?.msg ??
  e?.message ?? 'Неизвестная ошибка';

const snapCols = (c: TaskViewColumn[]) =>
  c.map((x) => ({ ...x, tasks: { ...x.tasks, items: [...x.tasks.items] } }));

export const getTaskTags = (t: TaskViewItem): TaskTag[] => t.tags ?? t.tag ?? [];

const normalizeDecimalString = (value: string) => {
  const v = value.trim().replace(',', '.');
  const m = v.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
  if (!m) return value;
  const sign = m[1] === '-' ? '-' : '';
  let intPart = m[2].replace(/^0+(?=\d)/, '');
  if (!intPart) intPart = '0';
  const frac = (m[3] ?? '').replace(/0+$/, '');
  return frac ? `${sign}${intPart}.${frac}` : `${sign}${intPart}`;
};

export const toNumberOrNull = (v: unknown): number | null => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const normalized = normalizeDecimalString(String(v));
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

export const fmtHours = (v: unknown) => {
  if (v == null || v === '') return '—';
  const n = toNumberOrNull(v);
  if (n != null) {
    return `${n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ч`;
  }
  const s = normalizeDecimalString(String(v));
  return s.length > 18 ? `${s.slice(0, 18)}… ч` : `${s} ч`;
};

export const getTaskTicketNumber = (task: TaskViewItem) => {
  const explicit = String(task.ticket_number ?? '').trim();
  if (explicit) return explicit;
  if (!task.ticket_id || !task.number) return null;
  const parts = String(task.number).split('-');
  if (parts.length < 2) return null;
  return parts.slice(0, -1).join('-');
};

export const getTaskTicketPath = (task: TaskViewItem) => {
  const number = getTaskTicketNumber(task);
  if (number) return `/tickets/${number}`;
  return task.ticket_id ? `/tickets/${task.ticket_id}` : null;
};
