import { type AnalyticsTask } from '../model/types';

export function toNumber(
  value: unknown,
): number {
  if (
    value == null ||
    value === ''
  ) {
    return 0;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? value
      : 0;
  }

  const parsed = Number(
    String(value)
      .trim()
      .replace(',', '.'),
  );

  return Number.isFinite(parsed)
    ? parsed
    : 0;
}

export function formatHours(value: number) {
  const sign =
    value > 0 ? '' : '';

  return `${sign}${value.toLocaleString(
    'ru-RU',
    {
      maximumFractionDigits: 2,
    },
  )} ч`;
}

export function formatSignedHours(
  value: number,
) {
  const sign =
    value > 0 ? '+' : '';

  return `${sign}${value.toLocaleString(
    'ru-RU',
    {
      maximumFractionDigits: 2,
    },
  )} ч`;
}

export function formatPercent(
  value: number,
) {
  const sign =
    value > 0 ? '+' : '';

  return `${sign}${value.toLocaleString(
    'ru-RU',
    {
      maximumFractionDigits: 1,
    },
  )}%`;
}

function getDueTimestamp(
  dueDate?: string | null,
): number | null {
  if (!dueDate) {
    return null;
  }

  /*
   * YYYY-MM-DD трактуем как
   * конец указанного локального дня.
   */
  if (
    /^\d{4}-\d{2}-\d{2}$/.test(
      dueDate,
    )
  ) {
    const [year, month, day] =
      dueDate
        .split('-')
        .map(Number);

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

  const timestamp = new Date(
    dueDate,
  ).getTime();

  return Number.isFinite(
    timestamp,
  )
    ? timestamp
    : null;
}

/*
 * Просроченная ПРЯМО СЕЙЧАС задача.
 *
 * Выполненные сюда специально
 * не входят.
 */
export function isCurrentlyOverdue(
  task: AnalyticsTask,
): boolean {
  if (
    task.status === 'done' ||
    task.status === 'cancelled'
  ) {
    return false;
  }

  const dueAt =
    getDueTimestamp(
      task.due_date,
    );

  if (dueAt == null) {
    return false;
  }

  return Date.now() > dueAt;
}

/*
 * Была ли завершённая задача
 * закончена позже дедлайна.
 */
export function wasCompletedLate(
  task: AnalyticsTask,
): boolean {
  const dueAt =
    getDueTimestamp(
      task.due_date,
    );

  if (
    dueAt == null ||
    !task.completed_at
  ) {
    return false;
  }

  const completedAt =
    new Date(
      task.completed_at,
    ).getTime();

  if (
    !Number.isFinite(
      completedAt,
    )
  ) {
    return false;
  }

  return completedAt > dueAt;
}

export function getCycleTimeHours(
  task: AnalyticsTask,
): number | null {
  if (
    !task.started_at ||
    !task.completed_at
  ) {
    return null;
  }

  const started =
    new Date(
      task.started_at,
    ).getTime();

  const completed =
    new Date(
      task.completed_at,
    ).getTime();

  if (
    !Number.isFinite(started) ||
    !Number.isFinite(completed) ||
    completed < started
  ) {
    return null;
  }

  return (
    (completed - started) /
    3600000
  );
}

export function formatDuration(
  hours: number,
) {
  if (!Number.isFinite(hours)) {
    return '—';
  }

  if (hours < 1) {
    const minutes = Math.round(
      hours * 60,
    );

    return `${minutes} мин`;
  }

  if (hours < 24) {
    return `${hours.toLocaleString(
      'ru-RU',
      {
        maximumFractionDigits: 1,
      },
    )} ч`;
  }

  const days = Math.floor(
    hours / 24,
  );

  const remainingHours =
    Math.round(hours % 24);

  if (!remainingHours) {
    return `${days} д`;
  }

  return `${days} д ${remainingHours} ч`;
}
