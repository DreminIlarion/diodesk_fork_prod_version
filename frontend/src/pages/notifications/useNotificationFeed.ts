import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi, ticketsApi, type Notification } from '@/entities/api/client';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { toast } from '@/shared/ui/use-toast';
import { useEntryState } from '@/shared/hooks/useEntryState';

export function useNotificationFeed() {
  const navigate = useNavigate();
  const { unreadCount, refreshUnreadCount, lastNotification } = useNotifications();
  const [filter, setFilter] = useEntryState('notifications', {page:1, unread:false});
  const { page, unread } = filter;
  const [items, setItems] = useState<Notification[]>([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState<number>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string>();
  const revision = useRef(0);

  const reload = useCallback(async () => {
    const current = ++revision.current;
    setLoading(true);
    setFailed(false);
    try {
      const data = await notificationsApi.getAll(page, 20, unread);
      if (current !== revision.current) return;
      const last = Math.max(1, data.total_pages);
      if (page > last) {
        setFilter({page:last, unread});
        return;
      }
      setItems(data.items);
      setPages(last);
      if (!unread) setTotal(data.total_items);
    } catch {
      if (current === revision.current) setFailed(true);
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, [page, unread, setFilter]);

  useEffect(() => {
    void reload();
    return () => { revision.current++; };
  }, [reload]);

  const seen = useRef(lastNotification);
  useEffect(() => {
    if (!lastNotification || seen.current === lastNotification) return;
    const timer = setTimeout(() => { seen.current = lastNotification; if (unread) setTotal(undefined); void reload(); }, 300);
    return () => clearTimeout(timer);
  }, [lastNotification, reload, unread]);

  function refresh() {
    void refreshUnreadCount();
    void reload();
  }

  async function mark(item?: Notification) {
    if (busy || item?.read) return;
    setBusy(item?.id ?? 'all');
    try {
      if (item) await notificationsApi.markAsRead(item.id);
      else await notificationsApi.markAllAsRead();
      setItems(rows => unread ? rows.filter(row => item && row.id !== item.id) :
        rows.map(row => !item || row.id === item.id ? {...row,read:true} : row));
      await Promise.all([refreshUnreadCount(), reload()]);
      if (!item) toast({title:'Все уведомления прочитаны', variant:'success'});
    } catch {
      toast({title:'Не удалось отметить прочитанным', description:'Попробуйте ещё раз.', variant:'destructive'});
    } finally {
      setBusy(undefined);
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
      setLoading(true);
      setItems([]);
      setFilter({unread:next, page:index});
      window.scrollTo({top:0});
    },
  };
}
