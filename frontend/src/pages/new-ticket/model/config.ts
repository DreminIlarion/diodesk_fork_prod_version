import type { TicketTag } from '@/entities/types';

// =============================================================================
// Constants
// =============================================================================
export const AI_TIMEOUT_MS = 5000;

export const MAX_FILES = 10;

export const MAX_FILE_SIZE = 25 * 1024 * 1024;

export { PRIORITIES, TICKET_TYPES } from '@/entities/ticket/presentation';

//теги
export const PRESET_TAGS: TicketTag[] = [
  { name: 'Ошибка', color: '#ea580c' },
  { name: 'Доработка', color: '#059669' },
  { name: 'Интеграция', color: '#2563eb' },
  { name: 'Обучение', color: '#16a34a' },

  { name: 'Доступы', color: '#ca8a04' },
  { name: 'Отчёты', color: '#0891b2' },
  { name: 'Обмен данными', color: '#7c3aed' },
  { name: 'Настройка', color: '#64748b' },
];

export const CAN_SELECT_COUNTERPARTY_ROLES = [
  'admin',
  'support_agent',
  'support_manager',
  'executor',
];

export const DIO_COMPANY_ID = import.meta.env.VITE_DIO_COMPANY_ID.trim().toLowerCase();

const stageStatuses: Record<string, string> = {
  planned: 'Запланирован',
  active: 'В работе',
  on_hold: 'На паузе',
  completed: 'Завершён',
  skipped: 'Пропущен',
  overdue: 'Просрочен',
};

export function stageStatusLabel(status: string) {
  return stageStatuses[status] ?? 'Статус не указан';
}
