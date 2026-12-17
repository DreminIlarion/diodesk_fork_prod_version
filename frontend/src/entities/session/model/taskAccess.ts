import type { User } from '@/entities/types';

const staffRoles = new Set([
  'admin', 'support_manager', 'support_agent', 'developer', 'account_manager', 'finance', 'executor',
]);

export function canViewTasks(user: User | null): boolean {
  if (!user) return false;
  const roles = user.roles ?? [user.role];
  return roles.length > 0 && roles.every(role => staffRoles.has(role));
}
