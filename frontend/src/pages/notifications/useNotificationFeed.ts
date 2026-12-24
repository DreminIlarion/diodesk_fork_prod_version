import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMarkNotifications, useNotificationKeys } from '@/entities/notification/model/queries';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi, ticketsApi, type Notification } from '@/entities/api/client';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { toast } from '@/shared/ui/use-toast';
import { useEntryState } from '@/shared/hooks/useEntryState';

export function useNotificationFeed() {
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const [filter, setFilter] = useEntryState('notifications', {page:1, unread:false});
  const { page, unread } = filter;
  const client = useQueryClient();
  const keys = useNotificationKeys();
  const mutation = useMarkNotifications();
  const busy = keys.pending ? mutation.variables ?? 'all' : undefined;
  const list = useQuery({
    queryKey: [...keys.lists, unread, page],
    queryFn: ({ signal }) => notificationsApi.getAll(page, 20, unread, signal),
    enabled: keys.enabled,
  });
  const items = list.data?.items ?? [];
  const pages = Math.max(1, list.data?.total_pages ?? 1);
  const total = unread
    ? client.getQueryData<typeof list.data>([...keys.lists, false, 1])?.total_items
    : list.data?.total_items;
  const loading = list.isPending;
  const failed = list.isError && !list.data;

  useEffect(() => {
    if (!busy && list.data && page > pages) setFilter({ page: pages, unread });
  }, [busy, list.data, page, pages, unread, setFilter]);

  function refresh() {
    void client.invalidateQueries({ queryKey: keys.root });
  }

  async function mark(item?: Notification) {
    if (item?.read || client.isMutating({ mutationKey: keys.write })) return;
    try {
      await mutation.mutateAsync(item?.id);
    } catch {
      // The mutation restores all affected pages and displays the error.
    }
  }

  async function open(item: Notification) {
    if (busy) return;
    if (!item.read) await mark(item);
    const data = item.data;
    try {
      const number = data?.number || (data?.ticket_id && (await ticketsApi.getById(data.ticket_id)).number);
      if (number) navigate('/tickets/' + encodeURIComponent(number));
    } catch {
      toast({title:'Не удалось открыть заявку', variant:'destructive'});
    }
  }

  return { items, unreadCount, total, pages, page, unread, busy, loading, failed, mark, open, refresh,
    select: (next: boolean, index = 1) => {
      setFilter({unread:next, page:index});
      window.scrollTo({top:0});
    },
  };
}
