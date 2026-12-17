import { AlertTriangle, CheckCircle, Edit3, Flame, HelpCircle, MessageSquare, SignalHigh,
  SignalLow, SignalMedium, Zap } from 'lucide-react';

export const STATUS_MAP: Record<string, { label: string; color: string }> = {
  'new': { label: 'Новый', color: 'status-new' },
  'pending_approval': { label: 'На согласовании', color: 'status-agreement' },
  'open': { label: 'Открыт', color: 'status-open' },
  'in_progress': { label: 'В работе', color: 'status-progress' },
  'paused': { label: 'На паузе', color: 'status-waiting' },
  'waiting': { label: 'Ожидает ответа', color: 'status-waiting' },
  'resolved': { label: 'Решён', color: 'status-resolved' },
  'closed': { label: 'Закрыт', color: 'status-closed' },
  'reopened': { label: 'Переоткрыт', color: 'status-reopened' },
  'rejected': { label: 'Отклонён', color: 'status-rejected' },
  'canceled': { label: 'Отменён', color: 'status-closed' },
};

export const STATUS_OPTIONS = Object.entries(STATUS_MAP).map(([value, { label, color }]) => ({
  value, label, color,
}));

export const PRIORITIES = [
  {
    value: 'low',
    label: 'Низкий',
    desc: 'Можно выполнить планово',
    icon: SignalLow,
    iconColor: 'text-[var(--priority-low-text)]',
    selected: 'priority-low',
  },
  {
    value: 'medium',
    label: 'Средний',
    desc: 'Стандартный приоритет',
    icon: SignalMedium,
    iconColor: 'text-[var(--priority-medium-text)]',
    selected: 'priority-medium',
  },
  {
    value: 'high',
    label: 'Высокий',
    desc: 'Требует внимания',
    icon: SignalHigh,
    iconColor: 'text-[var(--priority-high-text)]',
    selected: 'priority-high',
  },
  {
    value: 'critical',
    label: 'Критический',
    desc: 'Нужна срочная реакция',
    icon: Flame,
    iconColor: 'text-[var(--priority-critical-text)]',
    selected: 'priority-critical',
  },
] as const;

export const TICKET_TYPES = [
  {
    value: 'Инцидент',
    label: 'Инцидент',
    desc: 'Сбой или ошибка',
    icon: AlertTriangle,
    color: 'text-[var(--type-incident-text)]',
    badge: 'type-incident',
  },
  {
    value: 'Запрос на услугу',
    label: 'Запрос на услугу',
    desc: 'Стандартная услуга',
    icon: CheckCircle,
    color: 'text-[var(--type-service-text)]',
    badge: 'type-service',
  },
  {
    value: 'Консультация',
    label: 'Консультация',
    desc: 'Вопрос или консультация',
    icon: HelpCircle,
    color: 'text-[var(--type-consultation-text)]',
    badge: 'type-consultation',
  },
  {
    value: 'Жалоба',
    label: 'Жалоба',
    desc: 'Жалоба клиента',
    icon: AlertTriangle,
    color: 'text-[var(--type-complaint-text)]',
    badge: 'type-complaint',
  },
  {
    value: 'Задача',
    label: 'Задача',
    desc: 'Планируемая работа',
    icon: CheckCircle,
    color: 'text-[var(--type-task-text)]',
    badge: 'type-task',
  },
  {
    value: 'Проблема',
    label: 'Проблема',
    desc: 'Поиск корневой причины',
    icon: AlertTriangle,
    color: 'text-[var(--type-problem-text)]',
    badge: 'type-problem',
  },
  {
    value: 'Запрос на изменение',
    label: 'Запрос на изменение',
    desc: 'Изменение системы',
    icon: Edit3,
    color: 'text-[var(--type-change-text)]',
    badge: 'type-change',
  },
  {
    value: 'Улучшение',
    label: 'Улучшение',
    desc: 'Улучшение функциональности',
    icon: Zap,
    color: 'text-[var(--type-improvement-text)]',
    badge: 'type-improvement',
  },
  {
    value: 'Прочее',
    label: 'Прочее',
    desc: 'Другая категория',
    icon: MessageSquare,
    color: 'text-[var(--type-other-text)]',
    badge: 'type-other',
  },
] as const;

export const PRIORITY_OPTIONS = PRIORITIES.map(({value,label,selected})=>({value,label,color:selected}));
export const PRIORITY_MAP: Record<string, {label:string; color:string}> =
  Object.fromEntries(PRIORITY_OPTIONS.map(p=>[p.value,p]));
export const STATUS_LABELS: Record<string,string> = Object.fromEntries(STATUS_OPTIONS.map(s=>[s.value,s.label]));
export const PRIORITY_LABELS: Record<string,string> = Object.fromEntries(PRIORITIES.map(p=>[p.value,p.label]));

export const getStatusColor = (value:string) => STATUS_MAP[value]?.color ?? 'status-closed';
export const getPriorityColor = (value:string) => PRIORITY_MAP[value]?.color ?? 'priority-medium';
export const getTypeColor = (value:string) => TICKET_TYPES.find(t=>t.value===value)?.badge ?? 'type-other';
