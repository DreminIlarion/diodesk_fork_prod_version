import type { User } from '@/entities/types';

const staffRoles = new Set([
  'admin', 'support_manager', 'support_agent', 'developer', 'account_manager', 'finance', 'executor',
]);

export function canViewTasks(user: Pick<User, 'role'> & { roles?: string[] } | null): boolean {
  if (!user) return false;
  const roles = user.roles ?? [user.role];
  return roles.length > 0 && roles.every(role => staffRoles.has(role));
}

const reviewRoles = new Set(['admin', 'developer', 'support_manager', 'support_agent']);
type Candidate = {role: User['role']; roles?: string[]; is_active?: boolean};
export function taskStaff(user: Candidate) {
  return user.is_active !== false && canViewTasks(user);
}
export function canReviewTask(user: Candidate) {
  return taskStaff(user) && (user.roles ?? [user.role]).some(role => reviewRoles.has(role));
}
