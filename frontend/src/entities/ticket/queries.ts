import { useMutation, useMutationState, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import { ticketsApi } from '@/entities/api/client';
import type { PaginatedResponse, TicketListItem, TicketStatus } from '@/entities/types';

type Rows = InfiniteData<PaginatedResponse<TicketListItem>>;
type Change = { reason?: string; id: string; status: string; previous: string; number: string };
type Counts = { total: number; new: number; in_progress: number; critical: number };
const statusKey = ['tickets', 'change-status'];

export function cachedTicket(client: QueryClient, number: string) {
  for (const [, result] of client.getQueriesData<Rows>({ queryKey: ['tickets', 'rows'] })) {
    for (const page of result?.pages ?? []) {
      const row = page.items.find(item => item.number === number);
      if (row) return row;
    }
  }
}

export function usePendingStatuses() {
  return useMutationState({
    filters: { mutationKey: statusKey, status: 'pending' },
    select: mutation => mutation.state.variables as Change,
  });
}

function progress(status: string) {
  return Number(['open', 'in_progress'].includes(status));
}

export function adjustCounts(counts: Counts, { status, previous }: Change) {
  return {
    ...counts,
    new: Math.max(0, counts.new + Number(status === 'new') - Number(previous === 'new')),
    in_progress: Math.max(0, counts.in_progress + progress(status) - progress(previous)),
  };
}

// Pending changes are rendered over the server snapshot. Failed mutations disappear
// independently, so rolling back one row cannot undo another row's successful change.
export function useTicketStatus(id?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: [...statusKey, id],
    mutationFn: ({ id, status, reason }: Change) => ticketsApi.updateTicketStatus(id, status as TicketStatus, reason),
    onSuccess: async (ticket, change) => {
      const reading = client.getQueryCache().findAll({
        queryKey: ['tickets'], fetchStatus: 'fetching',
        predicate: q => q.queryKey[1] === 'rows' || q.queryKey[1] === 'stats',
      });
      await Promise.all(reading.map(q => client.cancelQueries({ queryKey: q.queryKey, exact: true })));
      const status = ticket.status ?? change.status;
      void client.invalidateQueries({queryKey:['tickets','directory']});
      const rows = { queryKey: ['tickets', 'rows'] };
      client.setQueriesData<Rows>(rows, data => data && ({
        ...data,
        pages: data.pages.map(page => ({
          ...page,
          items: page.items.map(row => row.id === change.id
            ? { ...row, status } : row),
        })),
      }));
      client.setQueriesData<Counts>({ queryKey: ['tickets', 'stats'] }, data =>
        data && adjustCounts(data, { ...change, status }));
      void client.invalidateQueries({ queryKey: ['tickets', 'detail', change.number] });
      void client.invalidateQueries({ queryKey: ['tickets', 'history', change.id] });
      for (const q of reading) {
        void client.invalidateQueries({ queryKey: q.queryKey, exact: true });
      }
      // A status filter can move the row across pages. Reconcile those pages on the server.
      void client.invalidateQueries({ ...rows, predicate: q => !reading.includes(q) && !!(q.queryKey[2] as { status?: unknown }).status });
    },
  });
}
