import { useTicketFilters } from './useTicketFilters';
import { useTicketResults } from './useTicketResults';

export function useTicketsModel() {
  const ticketFilters = useTicketFilters();
  const ticketResults = useTicketResults(ticketFilters);

  return { ...ticketFilters, ...ticketResults };
}
