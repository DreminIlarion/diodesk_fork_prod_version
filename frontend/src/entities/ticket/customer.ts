import type { Ticket, TicketListItem } from '@/entities/types';

export function isCustomerParticipant(ticket: Ticket | TicketListItem, uid: string) {
  const assignee = 'assignee_id' in ticket ? ticket.assignee_id : ticket.assignee?.id;
  return !!uid && (uid === (ticket.reporter_id ?? ticket.reporter?.id) || uid === assignee);
}
