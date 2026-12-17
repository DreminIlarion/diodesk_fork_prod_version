import type { TaskStatus } from '@/entities/types';

export const STATUS_ORDER: TaskStatus[] = [
  'backlog',
  'todo',
  'in_progress',
  'paused',
  'blocked',
  'to_review',
  'to_fix',
  'to_test',
  'done',
  'cancelled',
];

export const STATUS_LABEL: Record<
  TaskStatus,
  string
> = {
  backlog: 'В резерве',
  todo: 'Готово к выполнению',
  in_progress: 'В работе',
  paused: 'На паузе',
  blocked: 'Приостановлено',
  to_review: 'На проверке',
  to_fix: 'На доработку',
  to_test: 'На тестировании',
  done: 'Выполнено',
  cancelled: 'Отменено',
};

export const STATUS_COLOR: Record<
  TaskStatus,
  string
> = {
  backlog: 'bg-gray-400',
  todo: 'bg-blue-500',
  in_progress: 'bg-amber-500',
  paused: 'bg-gray-400',
  blocked: 'bg-red-500',
  to_review: 'bg-violet-500',
  to_fix: 'bg-orange-500',
  to_test: 'bg-cyan-500',
  done: 'bg-emerald-500',
  cancelled: 'bg-gray-500',
};
