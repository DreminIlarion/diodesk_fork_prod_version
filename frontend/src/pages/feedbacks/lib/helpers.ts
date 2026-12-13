export const apiErr = (error: any): string =>
  error?.response?.data?.error?.public_message ??
  error?.response?.data?.error?.message ??
  error?.response?.data?.detail?.[0]?.msg ??
  error?.message ??
  'Неизвестная ошибка';

export const fmtDate = (date: string): string =>
  new Date(date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const initials = (name?: string | null): string => {
  if (!name) return '?';

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
};
