import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { PaginatedResponse, TicketListItem } from '@/entities/types';

type Rows = InfiniteData<PaginatedResponse<TicketListItem>>;

// The list and the board both store denormalized display names.
export function updateTicketNames(client: QueryClient, field: 'counterparty' | 'project', id: string, name: string) {
  const update = (row: TicketListItem) => {
    const ref = row[field];
    return ref?.id === id ? { ...row, [field]: { ...ref, name } } : row;
  };
  const rows = { queryKey: ['tickets', 'rows'] };
  client.setQueriesData<Rows>(rows, data => data && ({
    ...data, pages: data.pages.map(page => ({ ...page, items: page.items.map(update) })),
  }));
  for (const group of ['project', 'company']) {
    client.setQueriesData<TicketListItem[]>({ queryKey: ['tickets', group] }, list => list?.map(update));
  }
  // Searches may gain or lose rows. Also reconcile an older in-flight response.
  void client.invalidateQueries({
    ...rows,
    predicate: query => !!(query.queryKey[2] as { query?: string }).query || query.state.fetchStatus === 'fetching',
  });
}

export function refreshTicketCollections(client: QueryClient) {
  for (const group of ['company', 'stage', 'project', 'dashboard', 'support', 'my-company', 'directory']) {
    void client.invalidateQueries({ queryKey: ['tickets', group] });
  }
}

export function refreshTicketEvents(client: QueryClient, ids: Set<string>, numbers: Set<string>, reconnect: boolean) {
  void client.invalidateQueries({
    queryKey: ['tickets'],
    predicate: query => {
      if (reconnect) return true;
      const [, group, value] = query.queryKey;
      if (group === 'history') return ids.has(String(value));
      if (group === 'detail') {
        const ticket = query.state.data as { id?: string } | undefined;
        return numbers.has(String(value)) || (!!ticket?.id && ids.has(ticket.id));
      }
      return true;
    },
  });
}
