import type { TicketListItem } from '@/entities/types';
import { PRIORITY_RANK } from '../model/config';

export function compareTicketsByPriority(a: TicketListItem, b: TicketListItem) {
  const ra = PRIORITY_RANK[a.priority] ?? 0;
  const rb = PRIORITY_RANK[b.priority] ?? 0;

  // сначала более высокий приоритет
  if (rb !== ra) return rb - ra;

  // при равном приоритете — новые выше
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

/* ═══ УТИЛИТЫ ═══ */
export function toShortName(fullName: string | null | undefined): string {
  if (!fullName) return '—';
  if (fullName === 'ФИО не указано') return fullName;
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const [last, first, middle] = parts;
  const initials = [first, middle].filter(Boolean).map(p => `${p[0].toUpperCase()}.`).join('');
  return initials ? `${last} ${initials}` : last;
}

export function formatDate(d: string): string {
  if (!d) return '—';
  const date = new Date(d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const compareDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.floor((today.getTime() - compareDate.getTime()) / 86400000);
  if (diffDays === 0)
    return `Сегодня, ${date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
  if (diffDays === 1) return 'Вчера';
  if (diffDays < 7) return `${diffDays} дн. назад`;
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function toItems<T>(res: any): T[] {
  if (Array.isArray(res)) return res as T[];
  if (Array.isArray(res?.items)) return res.items as T[];
  return [];
}

export function sameStringArray(a: string[], b: string[]) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
