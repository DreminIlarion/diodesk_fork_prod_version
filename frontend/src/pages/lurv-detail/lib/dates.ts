export const todayISO = () => new Date().toISOString();

export const dateISO = (date: Date) => date.toISOString().split('T')[0];

export function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return dateISO(date);
}
