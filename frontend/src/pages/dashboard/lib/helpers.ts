import { CloudSun, Moon, Sun } from 'lucide-react';
import { STATUS_MAP, PRIORITY_MAP } from '../model/config';

export const getStatusLabel = (
  status: string,
) => STATUS_MAP[status]?.label || status;

export const getStatusColor = (
  status: string,
) =>
  STATUS_MAP[status]?.color ||
  'status-closed';

export const getPriorityLabel = (
  priority: string,
) =>
  PRIORITY_MAP[priority]?.label ||
  priority;

export const getPriorityColor = (
  priority: string,
) =>
  PRIORITY_MAP[priority]?.color ||
  'priority-medium';

export const getPriorityBar = (
  priority: string,
) =>
  PRIORITY_MAP[priority]?.bar || '';

/* ==========================================================================
   HELPERS
   ========================================================================== */
export function toShortName(
  fullName: string | null | undefined,
): string {
  if (!fullName) return '—';

  const parts = fullName
    .trim()
    .split(/\s+/);

  if (parts.length === 1) {
    return parts[0];
  }

  const [
    lastName,
    firstName,
    middleName,
  ] = parts;

  const initials = [
    firstName,
    middleName,
  ]
    .filter(Boolean)
    .map(
      (part) =>
        `${part[0].toUpperCase()}.`,
    )
    .join('');

  return initials
    ? `${lastName} ${initials}`
    : lastName;
}

export function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 6) {
    return {
      text: 'Доброй ночи',
      icon: Moon,
    };
  }

  if (hour < 12) {
    return {
      text: 'Доброе утро',
      icon: Sun,
    };
  }

  if (hour < 18) {
    return {
      text: 'Добрый день',
      icon: CloudSun,
    };
  }

  return {
    text: 'Добрый вечер',
    icon: Moon,
  };
}
