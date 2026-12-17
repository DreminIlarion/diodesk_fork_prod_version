/* ═══════════════════════════════════════════════════════════════
   ROLES
═══════════════════════════════════════════════════════════════ */
export const PROJECT_ROLES = [
  {
    value: 'owner',
    label: 'Владелец',
    color: 'text-[var(--accent)]',
    bg: 'bg-[var(--accent-soft)]',
    border: 'border-[var(--accent)]/20',
  },
  {
    value: 'manager',
    label: 'Менеджер',
    color: 'text-[var(--info)]',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
  },
  {
    value: 'contributor',
    label: 'Участник',
    color: 'text-[var(--success)]',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
  },
  {
    value: 'viewer',
    label: 'Наблюдатель',
    color: 'text-[var(--text-secondary)]',
    bg: 'bg-[var(--hover-2)]',
    border: 'border-[var(--border-color)]',
  },
  {
    value: 'customer',
    label: 'Клиент',
    color: 'text-violet-400',
    bg: 'bg-violet-500/10',
    border: 'border-violet-500/20',
  },
  {
    value: 'customer_manager',
    label: 'Менеджер клиента',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/20',
  },
] as const;

/* ═══════════════════════════════════════════════════════════════
   LABELS
═══════════════════════════════════════════════════════════════ */
import { PROJECT_STATUS_LABELS } from '@/entities/project/status';
export { PROJECT_STATUS_LABELS };

const ALL_STATUSES = [
  'active',
  'on_hold',
  'completed',
  'cancelled',
  'archived',
];

export const NEXT_STATUSES: Record<string, string[]> = {
  active: ALL_STATUSES.filter(status => status !== 'active'),
  on_hold: ALL_STATUSES.filter(status => status !== 'on_hold'),
  completed: ALL_STATUSES.filter(status => status !== 'completed'),
  cancelled: ALL_STATUSES.filter(status => status !== 'cancelled'),
  archived: ALL_STATUSES.filter(status => status !== 'archived'),
};

export const TICKET_STATUS_LABELS: Record<string, string> = {
  new: 'Новый',
  pending_approval: 'На согласовании',
  open: 'Открыт',
  in_progress: 'В работе',
  waiting: 'Ожидает ответа',
  paused: 'На паузе',
  resolved: 'Решён',
  closed: 'Закрыт',
  reopened: 'Переоткрыт',
  rejected: 'Отклонён',
  canceled: 'Отменён',
  cancelled: 'Отменён',
};

export const TICKET_PRIORITY_LABELS: Record<string, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
  critical: 'Критический',
};
