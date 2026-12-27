import type {ProjectStageResponse} from '@/entities/types';
export const parseDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : date;
};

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
