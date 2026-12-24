import React from 'react';
import { Circle, Timer, Eye, AlertCircle, CheckCircle2, Ban, RotateCcw } from 'lucide-react';
import type { TaskStatus, TaskPriority } from '@/entities/types';

/* ───────────────── constants ───────────────── */
export const SP_SERIES = [1, 2, 3, 5, 8, 13, 21];

export const PRI_LABEL: Record<TaskPriority, string> = {
  low: 'Низкий', medium: 'Средний', high: 'Высокий', critical: 'Критический',
};

export const STAGE_STATUS_LABEL: Record<string, string> = {
  planned: 'Запланирован',
  active: 'В работе',
  completed: 'Завершён',
  on_hold: 'На паузе',
  skipped: 'Пропущен',
  overdue: 'Просрочен',
};

export const PRI_LIST: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Низкий' },
  { value: 'medium', label: 'Средний' },
  { value: 'high', label: 'Высокий' },
  { value: 'critical', label: 'Критический' },
];

export const ST_LABEL: Record<TaskStatus, string> = {
  backlog: 'В резерве', todo: 'Готово к выполнению', in_progress: 'В работе',
  paused: 'На паузе', blocked: 'Приостановлено', to_review: 'На проверке',
  to_fix: 'На доработку', to_test: 'На тестировании', done: 'Выполнено',
  cancelled: 'Отменено',
};

export { TRANSITIONS } from './moveRoute';

export const ASSIGN_OK: Set<TaskStatus> = new Set([
  'backlog', 'todo', 'in_progress', 'paused', 'blocked', 'to_review', 'to_fix', 'to_test',
]);

export const EDIT_OK: Set<TaskStatus> = new Set(['backlog', 'todo', 'paused']);

export const COL_ORDER: TaskStatus[] = [
  'backlog', 'todo', 'in_progress', 'paused', 'blocked',
  'to_review', 'to_fix', 'to_test', 'done', 'cancelled',
];

export const CM: Record<string, {
  icon: React.ComponentType<{ className?: string }>; tc: string; dot: string;
  brd: string; chip: string; empty: string;
}> = {
  backlog: { icon: Circle, tc: 'text-[var(--text-primary)]/60', dot: 'bg-gray-400', brd: 'border-[var(--border-color)]', chip: 'bg-[var(--hover-2)] text-[var(--text-primary)]/60 border-[var(--border-color)]', empty: 'Пусто' },
  todo: { icon: AlertCircle, tc: 'text-blue-500', dot: 'bg-blue-500', brd: 'border-blue-500/30', chip: 'bg-blue-500/10 text-blue-500 border-blue-500/20', empty: 'Пусто' },
  in_progress: { icon: Timer, tc: 'text-amber-500', dot: 'bg-amber-500', brd: 'border-amber-500/30', chip: 'bg-amber-500/10 text-amber-500 border-amber-500/20', empty: 'Пусто' },
  paused: { icon: Ban, tc: 'text-[var(--text-primary)]/50', dot: 'bg-gray-400', brd: 'border-[var(--border-color)]', chip: 'bg-[var(--hover-2)] text-[var(--text-primary)]/50 border-[var(--border-color)]', empty: 'Пусто' },
  blocked: { icon: Ban, tc: 'text-red-500', dot: 'bg-red-500', brd: 'border-red-500/30', chip: 'bg-red-500/10 text-red-500 border-red-500/20', empty: 'Пусто' },
  to_review: { icon: Eye, tc: 'text-[var(--status-agreement-text)]', dot: 'bg-[var(--status-agreement-text)]', brd: 'border-[var(--status-agreement-border)]', chip: 'bg-[var(--status-agreement-bg)] text-[var(--status-agreement-text)] border-[var(--status-agreement-border)]', empty: 'Пусто' },
  to_fix: { icon: AlertCircle, tc: 'text-orange-500', dot: 'bg-orange-500', brd: 'border-orange-500/30', chip: 'bg-orange-500/10 text-orange-500 border-orange-500/20', empty: 'Пусто' },
  to_test: { icon: CheckCircle2, tc: 'text-cyan-500', dot: 'bg-cyan-500', brd: 'border-cyan-500/30', chip: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20', empty: 'Пусто' },
  done: { icon: CheckCircle2, tc: 'text-emerald-500', dot: 'bg-emerald-500', brd: 'border-emerald-500/30', chip: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', empty: 'Пусто' },
  cancelled: { icon: RotateCcw, tc: 'text-[var(--text-primary)]/40', dot: 'bg-gray-500/60', brd: 'border-[var(--border-color)]', chip: 'bg-[var(--hover-2)] text-[var(--text-primary)]/40 border-[var(--border-color)]', empty: 'Пусто' },
  review: { icon: Eye, tc: 'text-[var(--status-agreement-text)]', dot: 'bg-[var(--status-agreement-text)]', brd: 'border-[var(--status-agreement-border)]', chip: 'bg-[var(--status-agreement-bg)] text-[var(--status-agreement-text)] border-[var(--status-agreement-border)]', empty: 'Пусто' },
};

export const INP =
  'w-full px-3 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-sm placeholder-[var(--text-primary)]/40 focus:outline-none focus:border-[var(--accent)]/50 focus:ring-1 focus:ring-[var(--accent-ring)] transition-all';
