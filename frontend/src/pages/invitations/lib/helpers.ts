import type { Invitation } from '@/entities/types';
import { ROLE_LABELS } from '@/entities/types';

export function statusOf(inv: Invitation, now: number) {
  if (inv.is_used) return 'used';
  return Date.parse(inv.expires_at) > now ? 'pending' : 'expired';
}

export function roleLabel(inv: Invitation) {
  const roles = inv.granted_roles?.length ? inv.granted_roles : inv.assigned_role ? [inv.assigned_role] : [];
  return roles.map(role => ROLE_LABELS[role] ?? role).join(', ') || 'Без роли';
}

const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
const time = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
export function formatDate(value: string) {
  const at = new Date(value);
  return date.format(at) + ', ' + time.format(at);
}

export const searchKey = (text: string) => text.toLowerCase().replace(/\s+/g, '');
