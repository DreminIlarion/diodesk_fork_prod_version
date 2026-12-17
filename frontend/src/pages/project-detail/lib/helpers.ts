import { PROJECT_ROLES } from '../model/config';
import { type UserOption } from '../model/types';

export const getRoleMeta = (role: string) =>
  PROJECT_ROLES.find(item => item.value === role) ?? PROJECT_ROLES[2];

/* ═══════════════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════════════ */
export function getInitials(name?: string | null): string {
  if (!name?.trim()) return '?';

  const parts = name.trim().split(/\s+/);

  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  return parts[0].slice(0, 2).toUpperCase();
}

export function getUserName(user: UserOption): string {
  const extra = user as UserOption & { username?: string | null };

  return (
    user.full_name ||
    extra.username ||
    user.email ||
    'Пользователь'
  );
}

export function isUserActive(user: unknown): boolean {
  if (!user || typeof user !== 'object') return false;

  const record = user as Record<string, unknown>;
  const flags = [record.is_active, record.isActive, record.active];

  const hasInactiveFlag = flags.some(
    flag => flag === false || flag === 0 || flag === 'false',
  );

  return (
    !hasInactiveFlag &&
    record.status !== 'inactive' &&
    record.status !== 'disabled'
  );
}

export const fmtDate = (date?: string | null) => {
  if (!date) return '—';

  return new Date(date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const fmtDateTime = (date?: string | null) => {
  if (!date) return '—';

  return new Date(date).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
