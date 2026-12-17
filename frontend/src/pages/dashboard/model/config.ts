/* ==========================================================================
   СТАТУСЫ / ПРИОРИТЕТЫ
   ========================================================================== */
export const STATUS_MAP: Record<
  string,
  {
    label: string;
    color: string;
  }
> = {
  new: {
    label: 'Новый',
    color: 'status-new',
  },

  pending_approval: {
    label: 'На согласовании',
    color: 'status-agreement',
  },

  open: {
    label: 'Открыт',
    color: 'status-open',
  },

  in_progress: {
    label: 'В работе',
    color: 'status-progress',
  },

  waiting: {
    label: 'Ожидает ответа',
    color: 'status-waiting',
  },

  resolved: {
    label: 'Решён',
    color: 'status-resolved',
  },

  closed: {
    label: 'Закрыт',
    color: 'status-closed',
  },

  reopened: {
    label: 'Переоткрыт',
    color: 'status-reopened',
  },

  rejected: {
    label: 'Отклонён',
    color: 'status-rejected',
  },
};

export const PRIORITY_MAP: Record<
  string,
  {
    label: string;
    color: string;
    bar: string;
  }
> = {
  low: {
    label: 'Низкий',
    color: 'priority-low',
    bar: 'status-bar-resolved',
  },

  medium: {
    label: 'Средний',
    color: 'priority-medium',
    bar: 'status-bar-progress',
  },

  high: {
    label: 'Высокий',
    color: 'priority-high',
    bar: 'status-bar-waiting',
  },

  critical: {
    label: 'Критический',
    color: 'priority-critical',
    bar: 'status-bar-reopened',
  },
};

export const ACTIVE_STATUSES = [
  'pending_approval',
  'open',
  'in_progress',
  'waiting',
];

export const RESOLVED_STATUSES = [
  'resolved',
  'closed',
];
