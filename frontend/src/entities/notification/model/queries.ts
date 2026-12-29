import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi, type Notification } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { PaginatedResponse } from '@/entities/types';
import { toast } from '@/shared/ui/use-toast';

type Feed = PaginatedResponse<Notification>;

export function useNotificationKeys() {
  const account = useAuthStore(s => s.user?.id || s.user?.user_id);
  const root = ['notifications', account] as const;
  const lists = [...root, 'list'] as const;
  const write = [...root, 'read'] as const;
  const pending = useIsMutating({ mutationKey: write }) > 0;
  return {
    root, lists, write, pending, account,
    count: [...root, 'count'] as const,
    enabled: !!account && !pending,
  };
}

function markPage(data: Feed, unread: boolean, id?: string): Feed {
  if (!unread) {
    return { ...data, items: data.items.map(row =>
      !id || row.id === id ? { ...row, read: true } : row) };
  }
  const total = id ? Math.max(0, data.total_items - 1) : 0;
  const pages = Math.ceil(total / data.size);
  return {
    ...data, items: id ? data.items.filter(row => row.id !== id) : [],
    total_items: total, total_pages: pages, has_next: data.page < pages,
  };
}

export function useMarkNotifications() {
  const client = useQueryClient();
  const keys = useNotificationKeys();
  const sameAccount = () => {
    const { user } = useAuthStore.getState();
    return !!user && (user.id || user.user_id) === keys.account;
  };

  return useMutation({
    mutationKey: keys.write,
    mutationFn: (id?: string) => id
      ? notificationsApi.markAsRead(id)
      : notificationsApi.markAllAsRead(),
    onMutate: async id => {
      await client.cancelQueries({ queryKey: keys.root });
      const count = client.getQueryData<number>(keys.count);
      const lists = client.getQueriesData<Feed>({ queryKey: keys.lists });
      if (count != null) client.setQueryData(keys.count, id ? Math.max(0, count - 1) : 0);
      for (const [key, data] of lists) {
        if (data && (!id || (!key[keys.lists.length+2] && !key[keys.lists.length+3]) || data.items.some(row=>row.id===id))) client.setQueryData(key, markPage(data, key[keys.lists.length] === true, id));
      }
      return { count, lists };
    },
    onError: (_, __, snapshot) => {
      if (!sameAccount() || !snapshot) return;
      if (snapshot.count != null) client.setQueryData(keys.count, snapshot.count);
      for (const [key, data] of snapshot.lists) {
        if (data) client.setQueryData(key, data);
      }
      toast({ title: 'Не удалось отметить прочитанным', description: 'Попробуйте ещё раз.', variant: 'destructive' });
    },
    onSuccess: (_, id, snapshot) => {
      if (!sameAccount()) return;
      if (!id) toast({ title: 'Все уведомления прочитаны', variant: 'success' });
      void client.invalidateQueries({queryKey:[...keys.root,'companyUnread']});
      if (id) void client.invalidateQueries({queryKey:keys.lists,predicate:q=>!!q.queryKey[keys.lists.length+2] || !!q.queryKey[keys.lists.length+3]});
      // Removing a row shifts page boundaries only in the unread list.
      if (id && snapshot.lists.some(([key, data]) =>
        key[keys.lists.length] === true && data && data.total_pages > 1)) {
        void client.invalidateQueries({ queryKey: [...keys.lists, true] });
      }
    },
  });
}
