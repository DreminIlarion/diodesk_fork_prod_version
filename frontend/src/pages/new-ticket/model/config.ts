import { AlertTriangle, CheckCircle, Edit3, Flame, HelpCircle, MessageSquare, SignalHigh,
  SignalLow, SignalMedium, Zap } from 'lucide-react';
import type { TicketTag } from '@/entities/types';

// =============================================================================
// Constants
// =============================================================================
export const AI_TIMEOUT_MS = 5000;

export const MAX_FILES = 10;

export const MAX_FILE_SIZE = 25 * 1024 * 1024;

export const PRIORITIES = [
  {
    value: 'low',
    label: 'Низкий',
    desc: 'Можно выполнить планово',
    icon: SignalLow,
    iconColor: 'text-emerald-400',
    selected: 'border-emerald-500/50 bg-emerald-500/10',
  },
  {
    value: 'medium',
    label: 'Средний',
    desc: 'Стандартный приоритет',
    icon: SignalMedium,
    iconColor: 'text-yellow-400',
    selected: 'border-yellow-500/50 bg-yellow-500/10',
  },
  {
    value: 'high',
    label: 'Высокий',
    desc: 'Требует внимания',
    icon: SignalHigh,
    iconColor: 'text-orange-400',
    selected: 'border-orange-500/50 bg-orange-500/10',
  },
  {
    value: 'critical',
    label: 'Критический',
    desc: 'Нужна срочная реакция',
    icon: Flame,
    iconColor: 'text-red-400',
    selected: 'border-red-500/50 bg-red-500/10',
  },
] as const;

export const TICKET_TYPES = [
  {
    value: 'Инцидент',
    label: 'Инцидент',
    desc: 'Сбой или ошибка',
    icon: AlertTriangle,
    color: 'text-red-400',
  },
  {
    value: 'Запрос на услугу',
    label: 'Запрос на услугу',
    desc: 'Стандартная услуга',
    icon: CheckCircle,
    color: 'text-blue-400',
  },
  {
    value: 'Консультация',
    label: 'Консультация',
    desc: 'Вопрос или консультация',
    icon: HelpCircle,
    color: 'text-gray-400',
  },
  {
    value: 'Жалоба',
    label: 'Жалоба',
    desc: 'Жалоба клиента',
    icon: AlertTriangle,
    color: 'text-orange-400',
  },
  {
    value: 'Задача',
    label: 'Задача',
    desc: 'Планируемая работа',
    icon: CheckCircle,
    color: 'text-emerald-400',
  },
  {
    value: 'Проблема',
    label: 'Проблема',
    desc: 'Поиск корневой причины',
    icon: AlertTriangle,
    color: 'text-yellow-400',
  },
  {
    value: 'Запрос на изменение',
    label: 'Запрос на изменение',
    desc: 'Изменение системы',
    icon: Edit3,
    color: 'text-blue-400',
  },
  {
    value: 'Улучшение',
    label: 'Улучшение',
    desc: 'Улучшение функциональности',
    icon: Zap,
    color: 'text-emerald-400',
  },
  {
    value: 'Прочее',
    label: 'Прочее',
    desc: 'Другая категория',
    icon: MessageSquare,
    color: 'text-gray-400',
  },
] as const;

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
