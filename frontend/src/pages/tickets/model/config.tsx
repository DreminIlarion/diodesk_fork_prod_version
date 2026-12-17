export { STATUS_MAP, STATUS_OPTIONS, PRIORITY_MAP, PRIORITY_OPTIONS, TICKET_TYPES } from '@/entities/ticket/presentation';

export const KANBAN_STATUSES: string[] = [
  'new',
  'pending_approval',
  'open',
  'in_progress',
  'waiting',
  'paused',
  'resolved',
  'closed',
  'reopened',
  'rejected',
  'canceled',
];

export const PRIORITY_RANK: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};
