/* ═══ КОНСТАНТЫ ═══ */
export const ROLE_OPTIONS = [
  { value: 'all', label: 'Все мои проекты' },
  { value: 'owner', label: 'Где я владелец' },
  { value: 'member', label: 'Где я участник' },
] as const;

export const STATUS_OPTIONS = [
  { value: 'active', label: 'Активные' },
  { value: 'on_hold', label: 'На паузе' },
  { value: 'completed', label: 'Завершённые' },
  { value: 'archived', label: 'В архиве' },
  { value: 'cancelled', label: 'Отменённые' },
] as const;
