import { useTicketData } from './useTicketData';
import { useTicketActions } from './useTicketActions';

export function useTicketDetailModel() {
  const ticketData = useTicketData();
  const ticketActions = useTicketActions(ticketData);

  return { ...ticketData, ...ticketActions };
}
