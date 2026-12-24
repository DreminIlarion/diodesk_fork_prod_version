import type { TaskStatus } from '@/entities/types';
import { Clock, AlertTriangle, CheckCircle2, PlayCircle, PauseCircle, SkipForward,
  Route, LayoutGrid, GanttChart, Map as MapIcon, BarChart3, Table as TableIcon, Activity } from 'lucide-react';
import { type EffectiveStatus, type ViewType } from './types';

/* ═══════════════════════════════════════════════════════════════
   STATUS CONFIG
   ═══════════════════════════════════════════════════════════════ */
export const STATUS: Record<EffectiveStatus, {
  label: string;
  icon: React.ElementType;
  dot: string;
  bg: string;
  text: string;
  border: string;
  bar: string;
}> = {
  planned: {
    label: 'Запланирован', icon: Clock, dot: 'bg-slate-400',
    bg: 'bg-slate-500/10', text: 'text-slate-400',
    border: 'border-slate-400/20', bar: 'bg-slate-500',
  },
  active: {
    label: 'В работе', icon: PlayCircle, dot: 'bg-[var(--warning)]',
    bg: 'bg-[var(--warning)]/10', text: 'text-[var(--status-progress-text)]',
    border: 'border-[var(--status-progress-text)]/20', bar: 'bg-[var(--warning)]',
  },
  completed: {
    label: 'Завершён', icon: CheckCircle2, dot: 'bg-emerald-500',
    bg: 'bg-emerald-500/10', text: 'text-emerald-500',
    border: 'border-emerald-500/20', bar: 'bg-emerald-500',
  },
  on_hold: {
    label: 'На паузе', icon: PauseCircle, dot: 'bg-amber-500',
    bg: 'bg-amber-500/10', text: 'text-amber-500',
    border: 'border-amber-500/20', bar: 'bg-amber-500',
  },
  skipped: {
    label: 'Пропущен', icon: SkipForward, dot: 'bg-neutral-500',
    bg: 'bg-neutral-500/10', text: 'text-neutral-400',
    border: 'border-neutral-400/20', bar: 'bg-neutral-500',
  },
  overdue: {
    label: 'Просрочен', icon: AlertTriangle, dot: 'bg-[var(--accent)]',
    bg: 'bg-[var(--accent-soft)]', text: 'text-[var(--accent)]',
    border: 'border-[var(--accent)]/25', bar: 'bg-[var(--accent)]',
  },
};

export const VIEWS: { id: ViewType; label: string; icon: React.ElementType }[] = [
  { id: 'plan', label: 'Этапы', icon: Route },
  { id: 'records', label: 'Задачи и заявки', icon: TableIcon },
  { id: 'overview', label: 'Сводка', icon: Activity },
  { id: 'roadmap', label: 'Карта этапов', icon: MapIcon },
  { id: 'timeline', label: 'Диаграмма Ганта', icon: GanttChart },
  { id: 'board', label: 'Доска', icon: LayoutGrid },
  { id: 'analytics', label: 'Аналитика', icon: BarChart3 },
];

/* ═══════════════════════════════════════════════════════════════
   SHARED UI
   ═══════════════════════════════════════════════════════════════ */
export const inputCls = 'w-full px-4 py-3 rounded-xl bg-[var(--hover-2)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent)]/50 focus:ring-2 focus:ring-[var(--accent-soft)] transition-all';

export const labelCls = 'block mb-2 text-sm font-medium text-[var(--text-secondary)]';

export const NODE_R = 30;

export const NODE_D = NODE_R * 2;

export const CARD_W = 210;

export const COL_W = CARD_W + 65;

export const ROW_GAP = 285;

export const TOP_PAD = 50;

export const BOTTOM_PAD = 190;

/* ═══════════════════════════════════════════════════════════════
   STAGE DETAIL
   ═══════════════════════════════════════════════════════════════ */
export const ST_LABEL: Record<TaskStatus, string> = {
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
