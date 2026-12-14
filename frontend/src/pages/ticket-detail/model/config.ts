/* ═══════════════════════════════════════════════════════════════════
   РУСИФИКАЦИЯ РОЛЕЙ
   ═══════════════════════════════════════════════════════════════════ */
export const PRIORITY_LABELS: Record<string, string> = {
  'low': 'Низкий',
  'medium': 'Средний',
  'high': 'Высокий',
  'critical': 'Критический',
};

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Администратор',
  support_manager: 'Менеджер поддержки',
  support_agent: 'Агент поддержки',
  executor: 'Исполнитель',
  customer_admin: 'Админ клиента',
  customer: 'Клиент',
  developer: 'Разработчик',
  account_manager: 'Аккаунт-менеджер',
  finance: 'Финансы',
};

/* ═══════════════════════════════════════════════════════════════════
   СТАТУСЫ
   ═══════════════════════════════════════════════════════════════════ */
export const STATUS_TRANSITIONS: Record<string, string[]> = {
  new: ['pending_approval', 'canceled'],
  pending_approval: ['open', 'rejected'],
  open: ['in_progress', 'canceled'],
  in_progress: ['resolved', 'waiting', 'paused', 'canceled'],
  waiting: ['in_progress', 'resolved', 'canceled'],
  paused: ['in_progress', 'waiting', 'canceled'],
  resolved: ['closed', 'reopened'],
  closed: ['reopened'],
  reopened: ['open'],
  rejected: ['pending_approval'],
  canceled: [],
};

export const STATUS_LABELS: Record<string, string> = {
  'new': 'Новый',
  'pending_approval': 'На согласовании',
  'open': 'Открыт',
  'in_progress': 'В работе',
  'waiting': 'Ожидает ответа',
  'paused': 'На паузе',
  'resolved': 'Решён',
  'closed': 'Закрыт',
  'reopened': 'Переоткрыт',
  'rejected': 'Отклонён',
  'canceled': 'Отменён',
};

export const STATUS_PERMISSIONS: Record<string, string[]> = {
  'new': ['admin', 'support_agent', 'support_manager'],
  'pending_approval': ['admin', 'support_agent', 'support_manager'],
  'open': ['admin', 'support_agent', 'support_manager', 'executor'],
  'in_progress': ['admin', 'support_agent', 'support_manager', 'executor'],
  'paused': ['admin', 'support_agent', 'support_manager'],
  'waiting': ['admin', 'support_agent', 'support_manager', 'executor'],
  'resolved': ['admin', 'support_agent', 'support_manager', 'executor'],
  'closed': ['admin', 'support_agent', 'support_manager'],
  'reopened': ['admin', 'support_agent', 'support_manager'],
  'rejected': ['admin', 'support_agent', 'support_manager'],
  'canceled': ['admin', 'support_agent', 'support_manager'],
};

export const STATUS_DESCRIPTIONS: Record<string, string> = {
  'new': 'Заявка только создана, ожидает обработки',
  'pending_approval': 'Заявка ожидает согласования',
  'open': 'Заявка согласована и готова к работе',
  'in_progress': 'Над заявкой активно работают',
  'waiting': 'Для продолжения работы нужен ответ клиента.',
  'paused': 'Работа временно приостановлена.',
  'resolved': 'Работа выполнена, ждём подтверждения',
  'closed': 'Заявка закрыта',
  'reopened': 'Откройте заявку для повторной работы.',
  'rejected': 'Заявку можно повторно отправить на согласование.',
  'canceled': 'Заявка отменена. Дальнейших переходов нет.',
};

/* ═══════════════════════════════════════════════════════════════════
   RATING LABELS
   ═══════════════════════════════════════════════════════════════════ */
export const FEEDBACK_RATING_LABELS: Record<number, string> = {
  1: 'Очень плохо',
  2: 'Плохо',
  3: 'Нормально',
  4: 'Хорошо',
  5: 'Отлично',
};

// The domain has these states, but PATCH /status does not currently support
// pause and the rejection handler has no authorization predicate.
export const BLOCKED_TRANSITIONS: Record<string, string> = {
  paused: 'Поставить заявку на паузу в этом интерфейсе пока нельзя.',
  rejected: 'Отклонение заявки временно недоступно.',
};
