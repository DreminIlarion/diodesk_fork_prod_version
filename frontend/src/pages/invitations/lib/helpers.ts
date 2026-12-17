import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { Invitation } from '@/entities/types';
import { ROLES } from '../model/config';

export const getRoleMeta = (v: string) => ROLES.find(r => r.value === v);

// ─── Статус приглашения ──────────────────────────────────────────────────────
export function getInvitationStatus(inv: Invitation) {
  if (inv.is_used) return { label: 'Принято', cls: 'bg-green-500/15 text-[var(--success)] border border-green-500/20', Icon: CheckCircle2 };
  if (new Date(inv.expires_at) < new Date()) return { label: 'Истекло', cls: 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/15', Icon: XCircle };
  return { label: 'Ожидает', cls: 'bg-yellow-500/15 text-[var(--warning)] border border-yellow-500/20', Icon: Clock };
}
