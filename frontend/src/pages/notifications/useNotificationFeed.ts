import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMarkNotifications, useNotificationKeys } from '@/entities/notification/model/queries';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi, ticketsApi, type Notification } from '@/entities/api/client';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { toast } from '@/shared/ui/use-toast';
import { useEntryState } from '@/shared/hooks/useEntryState';

export function useNotificationFeed(company:string, types:string[]) {
  const navigate = useNavigate();
  const { unreadCount: allUnread } = useNotifications();
  const source = types.join(',');
  const filtered = !!company || !!source;
  const [filter, setFilter] = useEntryState('notification-view', {page:1, unread:false, company, source});
  const unread = filter.unread;
  const page = filter.company === company && filter.source === source ? filter.page : 1;
  const suffix = source ? [company,source] : [company];
  const client = useQueryClient();
  const keys = useNotificationKeys();
  const mutation = useMarkNotifications();
  const scoped = useQuery({
    queryKey:[...keys.root,'companyUnread',...suffix],
    enabled:keys.enabled && filtered,
    queryFn:({signal})=>notificationsApi.getUnreadCount(signal,company,types),
  });
  const unreadCount = filtered ? scoped.data ?? 0 : allUnread;
  const markFiltered = useMutation({
    mutationKey:keys.write,
    mutationFn:()=>notificationsApi.markAllAsRead(company,types),
    onSuccess:()=>toast({title:'Уведомления по фильтру прочитаны',variant:'success'}),
    onError:()=>toast({title:'Не удалось отметить прочитанным',variant:'destructive'}),
    onSettled:()=>{void client.invalidateQueries({queryKey:keys.root})},
  });
  const busy = keys.pending ? mutation.variables ?? 'all' : undefined;
  const list = useQuery({
    queryKey: [...keys.lists, unread, page, ...suffix],
    queryFn: ({ signal }) => notificationsApi.getAll(page, 20, unread, signal, company, types),
    enabled: keys.enabled,
  });
  useEffect(() => {
    if (filter.company !== company || filter.source !== source) setFilter({page:1,unread,company,source});
  },[filter,company,source,unread,setFilter]);

  const items = list.data?.items ?? [];
  const pages = Math.max(1, list.data?.total_pages ?? 1);
  const total = unread
    ? client.getQueryData<typeof list.data>([...keys.lists, false, 1, ...suffix])?.total_items
    : list.data?.total_items;
  const loading = list.isPending;
  const failed = list.isError && !list.data;

  useEffect(() => {
    if (!busy && list.data && page > pages) setFilter({ page: pages, unread, company, source });
  }, [busy, list.data, page, pages, unread, company, source, setFilter]);

  function refresh() {
    void client.invalidateQueries({ queryKey: keys.root });
  }

  async function mark(item?: Notification) {
    if (item?.read || client.isMutating({ mutationKey: keys.write })) return;
    try {
      if (!item && filtered) await markFiltered.mutateAsync();
      else await mutation.mutateAsync(item?.id);
    } catch {
      // The mutation restores all affected pages and displays the error.
    }
  }

  async function open(item: Notification) {
    if (busy) return;
    if (!item.read) await mark(item);
    const data = item.data;
    try {
      if (data?.task_id) {
        navigate('/tasks/' + encodeURIComponent(data.task_id));
        return;
      }
      const number = data?.number || (data?.ticket_id && (await ticketsApi.getById(data.ticket_id)).number);
      if (number) navigate('/tickets/' + encodeURIComponent(number));
    } catch {
      toast({title:'Не удалось открыть заявку', variant:'destructive'});
    }
  }

  return { items, unreadCount, total, pages, page, unread, busy, loading, failed, mark, open, refresh,
    select: (next: boolean, index = 1) => {
      setFilter({unread:next, page:index, company, source});
      window.scrollTo({top:0});
    },
  };
}
