import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles, MessageSquare, HelpCircle, Edit3 } from 'lucide-react';

export const KANBAN_STATUSES: string[] = [
  'new',
  'pending_approval',
  'open',
  'in_progress',
  'waiting',
  'resolved',
  'closed',
  'reopened',
  'rejected',
  'canceled',
];

/* ═══ СТАТУСЫ ═══ */
export const STATUS_MAP: Record<string, { label: string; color: string }> = {
  'new': { label: 'Новый', color: 'status-new' },
  'pending_approval': { label: 'На согласовании', color: 'status-agreement' },
  'open': { label: 'Открыт', color: 'status-open' },
  'in_progress': { label: 'В работе', color: 'status-progress' },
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

/* ═══ ПРИОРИТЕТЫ ═══ */
export const PRIORITY_MAP: Record<string, { label: string; color: string }> = {
  'low': { label: 'Низкий', color: 'priority-low' },
  'medium': { label: 'Средний', color: 'priority-medium' },
  'high': { label: 'Высокий', color: 'priority-high' },
  'critical': { label: 'Критический', color: 'priority-critical' },
};

export const PRIORITY_RANK: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export const PRIORITY_OPTIONS = Object.entries(PRIORITY_MAP).map(([value, { label, color }]) => ({
  value, label, color,
}));

/* ═══ ТИПЫ ЗАЯВОК ═══ */
export const TICKET_TYPES: { value: string; label: string; icon: ReactNode; color: string }[] = [
  { value: 'Инцидент', label: 'Инцидент', icon: <AlertTriangle size={14} />, color: 'type-incident' },
  { value: 'Запрос на услугу', label: 'Запрос на услугу', icon: <CheckCircle2 size={14} />, color: 'type-service' },
  { value: 'Консультация', label: 'Консультация', icon: <HelpCircle size={14} />, color: 'type-consultation' },
  { value: 'Жалоба', label: 'Жалоба', icon: <AlertTriangle size={14} />, color: 'type-complaint' },
  { value: 'Задача', label: 'Задача', icon: <CheckCircle2 size={14} />, color: 'type-task' },
  { value: 'Проблема', label: 'Проблема', icon: <AlertTriangle size={14} />, color: 'type-problem' },
  { value: 'Запрос на изменение', label: 'Запрос на изменение', icon: <Edit3 size={14} />, color: 'type-change' },
  { value: 'Улучшение', label: 'Улучшение', icon: <Sparkles size={14} />, color: 'type-improvement' },
  { value: 'Прочее', label: 'Прочее', icon: <MessageSquare size={14} />, color: 'type-other' },
];
