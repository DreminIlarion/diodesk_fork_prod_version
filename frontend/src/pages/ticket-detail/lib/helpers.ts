import { ROLE_LABELS } from '../model/config';

export function getRoleLabel(role: string): string {
  return ROLE_LABELS[role] || role;
}

export function hasRole(userRoles: string[] | undefined, targetRole: string): boolean {
  return userRoles?.includes(targetRole) ?? false;
}

export function hasAnyRole(userRoles: string[] | undefined, targetRoles: string[]): boolean {
  return targetRoles.some(role => userRoles?.includes(role)) ?? false;
}
