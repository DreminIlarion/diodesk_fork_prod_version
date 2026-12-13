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
  'new': ['pending_approval', 'canceled'],
  'pending_approval': ['open', 'rejected'],
  'open': ['in_progress'],
  'in_progress': ['waiting', 'resolved'],
  'waiting': ['in_progress'],
  'resolved': ['closed'],
  'closed': ['reopened'],
  'reopened': ['open'],
  'rejected': ['closed'],
};

export const STATUS_LABELS: Record<string, string> = {
  'new': 'Новый',
  'pending_approval': 'На согласовании',
  'open': 'Открыт',
  'in_progress': 'В работе',
  'waiting': 'Ожидает ответа',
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
  'waiting': ['admin', 'support_agent', 'support_manager', 'executor'],
  'resolved': ['admin', 'support_agent', 'support_manager', 'executor'],
  'closed': ['admin', 'support_agent', 'support_manager'],
  'reopened': ['admin', 'support_agent', 'support_manager'],
  'rejected': ['admin', 'support_agent', 'support_manager'],
  'canceled': ['admin', 'support_agent', 'support_manager'],
};

const STATUS_DESCRIPTIONS: Record<string, string> = {
  'new': 'Заявка только создана, ожидает обработки',
  'pending_approval': 'Заявка создана, но ещё не согласован',
  'open': 'Заявка согласована и готова к работе',
  'in_progress': 'Над заявкой активно работают',
  'waiting': 'Ждём ответа от клиента',
  'resolved': 'Работа выполнена, ждём подтверждения',
  'closed': 'Заявка закрыта',
  'reopened': 'Заявка переоткрыта',
  'rejected': 'Заявка отклонена',
  'canceled': 'Заявка отменена',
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
