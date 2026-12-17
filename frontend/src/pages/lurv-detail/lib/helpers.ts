import { Sparkles, Coffee, Sunrise } from 'lucide-react';
import { TIMESHEET_STATUSES, WORKLOG_STATUSES, MOCK_COUNTERPARTIES, MOCK_PROJECTS,
  MOCK_TASKS } from '../model/config';

export const getTSStatusMeta = (s: string) => TIMESHEET_STATUSES.find(x => x.value === s) ?? TIMESHEET_STATUSES[0];

export const getWLStatusMeta = (s: string) => WORKLOG_STATUSES.find(x => x.value === s) ?? WORKLOG_STATUSES[0];

// ═══════════════════════════════════════════════════════════════════════════
// УТИЛИТЫ
// ═══════════════════════════════════════════════════════════════════════════
const fmtDate = (d: string) => new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

const fmtShort = (d: string) => new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });

export const fmtRelative = (d: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d); target.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - target.getTime()) / 86400000);
  if (diff === 0) return 'Сегодня';
  if (diff === 1) return 'Вчера';
  if (diff === -1) return 'Завтра';
  if (diff > 1 && diff < 7) return `${diff} ${diff < 5 ? 'дня' : 'дней'} назад`;
  return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
};

export const fmtHours = (h: string | number) => {
  const n = typeof h === 'string' ? parseFloat(h) : h;
  return `${n.toFixed(1)} ч`;
};

export const fmtPeriod = (start: string, end: string) => `${fmtShort(start)} — ${fmtShort(end)}`;

export const getCounterpartyName = (id: string | null) =>
  id ? MOCK_COUNTERPARTIES.find(c => c.id === id)?.name ?? null : null;

export const getProjectName = (id: string | null) =>
  id ? MOCK_PROJECTS.find(p => p.id === id)?.name ?? null : null;

export const getTask = (id: string | null) =>
  id ? MOCK_TASKS.find(t => t.id === id) : null;

export const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 6) return { text: 'Доброй ночи', icon: Coffee };
  if (h < 12) return { text: 'Доброе утро', icon: Sunrise };
  if (h < 18) return { text: 'Добрый день', icon: Sparkles };
  return { text: 'Добрый вечер', icon: Coffee };
};
