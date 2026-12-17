import { CheckCircle2, XCircle, Send, FileText } from 'lucide-react';
import { type Task, type Worklog, type Timesheet } from './types';
import { todayISO, daysAgo, dateISO } from '../lib/dates';

// ═══════════════════════════════════════════════════════════════════════════
// КОНСТАНТЫ
// ═══════════════════════════════════════════════════════════════════════════
export const TIMESHEET_STATUSES = [
  { value: 'draft', label: 'Черновик', color: 'text-[var(--text-primary)]/60', bg: 'bg-[var(--hover-2)]', border: 'border-[var(--border-color)]', icon: FileText },
  { value: 'submitted', label: 'На согласовании', color: 'text-[var(--warning)]', bg: 'bg-yellow-500/15', border: 'border-yellow-500/30', icon: Send },
  { value: 'approved', label: 'Согласован', color: 'text-[var(--success)]', bg: 'bg-[var(--success)]/10', border: 'border-emerald-500/30', icon: CheckCircle2 },
  { value: 'partially_approved', label: 'Частично согласован', color: 'text-blue-400', bg: 'bg-blue-500/15', border: 'border-blue-500/30', icon: CheckCircle2 },
  { value: 'rejected', label: 'Отклонён', color: 'text-red-400', bg: 'bg-red-500/15', border: 'border-red-500/30', icon: XCircle },
] as const;

export const WORKLOG_STATUSES = [
  { value: 'draft', label: 'Черновик', color: 'text-[var(--text-primary)]/60', bg: 'bg-[var(--hover-2)]', border: 'border-[var(--border-color)]' },
  { value: 'submitted', label: 'На согласовании', color: 'text-[var(--warning)]', bg: 'bg-yellow-500/15', border: 'border-yellow-500/30' },
  { value: 'approved', label: 'Согласован', color: 'text-[var(--success)]', bg: 'bg-[var(--success)]/10', border: 'border-emerald-500/30' },
  { value: 'rejected', label: 'Отклонён', color: 'text-red-400', bg: 'bg-red-500/15', border: 'border-red-500/30' },
] as const;

// ═══════════════════════════════════════════════════════════════════════════
// МОКОВЫЕ ДАННЫЕ
// ═══════════════════════════════════════════════════════════════════════════
export const MOCK_USER_ID = 'user-current';

export const MOCK_APPROVER_ID = 'user-manager';

export const MOCK_COUNTERPARTIES = [
  { id: 'cp-1', name: 'ДИО-Консалт' },
  { id: 'cp-2', name: 'ТехноСервис' },
  { id: 'cp-3', name: 'АльфаРешения' },
];

export const MOCK_PROJECTS = [
  { id: 'pr-1', name: 'Внедрение CRM', counterparty_id: 'cp-1' },
  { id: 'pr-2', name: 'Customer Portal', counterparty_id: 'cp-2' },
  { id: 'pr-3', name: 'Mobile App', counterparty_id: 'cp-3' },
];

// Задачи и тикеты, на которых пользователь работает
export const MOCK_TASKS: Task[] = [
  {
    id: 'ts-1', title: 'Реализация модуля авторизации',
    ticket_id: 'tk-1', ticket_number: 1024, ticket_title: 'Не работает авторизация',
    project_id: 'pr-1', project_name: 'Внедрение CRM',
    counterparty_id: 'cp-1', counterparty_name: 'ДИО-Консалт',
    assignee_id: MOCK_USER_ID, status: 'in_progress',
  },
  {
    id: 'ts-2', title: 'Оптимизация запросов БД',
    ticket_id: 'tk-2', ticket_number: 1025, ticket_title: 'Ошибка экспорта в Excel',
    project_id: 'pr-2', project_name: 'Customer Portal',
    counterparty_id: 'cp-2', counterparty_name: 'ТехноСервис',
    assignee_id: MOCK_USER_ID, status: 'in_progress',
  },
  {
    id: 'ts-3', title: 'Code review PR от Иванова',
    ticket_id: null, project_id: 'pr-1', project_name: 'Внедрение CRM',
    counterparty_id: 'cp-1', counterparty_name: 'ДИО-Консалт',
    assignee_id: MOCK_USER_ID, status: 'in_progress',
  },
  {
    id: 'ts-4', title: 'Подготовка демо-стенда',
    ticket_id: 'tk-3', ticket_number: 1031, ticket_title: 'Запрос на доработку отчётов',
    project_id: 'pr-3', project_name: 'Mobile App',
    counterparty_id: 'cp-3', counterparty_name: 'АльфаРешения',
    assignee_id: MOCK_USER_ID, status: 'open',
  },
];

export const MOCK_WORKLOGS: Worklog[] = [
  {
    id: 'wl-1', created_at: todayISO(), updated_at: todayISO(),
    timesheet_id: 't-1', ticket_id: 'tk-1', task_id: 'ts-1', user_id: MOCK_USER_ID,
    hours_spent: '4.00', entry_date: daysAgo(20),
    description: 'Анализ проблемы авторизации, поиск root cause в логах backend',
    status: 'approved', approved_by: MOCK_APPROVER_ID, approved_at: todayISO(), rejection_reason: null,
  },
  {
    id: 'wl-2', created_at: todayISO(), updated_at: todayISO(),
    timesheet_id: 't-1', ticket_id: 'tk-1', task_id: 'ts-1', user_id: MOCK_USER_ID,
    hours_spent: '3.50', entry_date: daysAgo(19),
    description: 'Исправление бага с JWT-токенами, добавление refresh-механизма',
    status: 'approved', approved_by: MOCK_APPROVER_ID, approved_at: todayISO(), rejection_reason: null,
  },
  {
    id: 'wl-3', created_at: todayISO(), updated_at: todayISO(),
    timesheet_id: 't-2', ticket_id: 'tk-2', task_id: 'ts-2', user_id: MOCK_USER_ID,
    hours_spent: '5.00', entry_date: daysAgo(9),
    description: 'Оптимизация запроса, стриминг вместо загрузки в память',
    status: 'submitted', approved_by: null, approved_at: null, rejection_reason: null,
  },
  {
    id: 'wl-4', created_at: todayISO(), updated_at: todayISO(),
    timesheet_id: 't-2', ticket_id: 'tk-2', task_id: 'ts-2', user_id: MOCK_USER_ID,
    hours_spent: '2.50', entry_date: daysAgo(10),
    description: 'Диагностика ошибки экспорта при больших объёмах',
    status: 'submitted', approved_by: null, approved_at: null, rejection_reason: null,
  },
  // СВОБОДНЫЕ — не привязаны к ЛУРВ
  {
    id: 'wl-5', created_at: todayISO(), updated_at: todayISO(),
    timesheet_id: null, ticket_id: null, task_id: 'ts-3', user_id: MOCK_USER_ID,
    hours_spent: '2.00', entry_date: daysAgo(2),
    description: 'Code review pull request',
    status: 'draft', approved_by: null, approved_at: null, rejection_reason: null,
  },
  {
    id: 'wl-6', created_at: todayISO(), updated_at: todayISO(),
    timesheet_id: null, ticket_id: 'tk-3', task_id: 'ts-4', user_id: MOCK_USER_ID,
    hours_spent: '1.50', entry_date: dateISO(new Date()),
    description: 'Подготовка стенда для презентации',
    status: 'draft', approved_by: null, approved_at: null, rejection_reason: null,
  },
  {
    id: 'wl-7', created_at: todayISO(), updated_at: todayISO(),
    timesheet_id: null, ticket_id: null, task_id: 'ts-3', user_id: MOCK_USER_ID,
    hours_spent: '3.00', entry_date: dateISO(new Date()),
    description: 'Встреча с заказчиком',
    status: 'draft', approved_by: null, approved_at: null, rejection_reason: null,
  },
];

export const MOCK_TIMESHEETS: Timesheet[] = [
  {
    id: 't-1', created_at: todayISO(), updated_at: todayISO(),
    user_id: MOCK_USER_ID,
    period_start: daysAgo(25), period_end: daysAgo(15),
    name: 'ЛУРВ за первую половину месяца — ДИО-Консалт',
    counterparty_id: 'cp-1', project_id: 'pr-1',
    status: 'approved',
    total_hours: '7.50', approved_hours: '7.50', pending_hours: '0.00', draft_hours: '0.00',
    worklogs_count: 2, worklog_ids: ['wl-1', 'wl-2'],
    submitted_at: todayISO(), approved_at: todayISO(), approved_by: MOCK_APPROVER_ID,
  },
  {
    id: 't-2', created_at: todayISO(), updated_at: todayISO(),
    user_id: MOCK_USER_ID,
    period_start: daysAgo(14), period_end: daysAgo(7),
    name: 'ЛУРВ за неделю — ТехноСервис',
    counterparty_id: 'cp-2', project_id: 'pr-2',
    status: 'submitted',
    total_hours: '7.50', approved_hours: '0.00', pending_hours: '7.50', draft_hours: '0.00',
    worklogs_count: 2, worklog_ids: ['wl-3', 'wl-4'],
    submitted_at: todayISO(), approved_at: null, approved_by: null,
  },
];
