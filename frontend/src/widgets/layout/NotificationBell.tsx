import * as Menu from '@radix-ui/react-dropdown-menu';
import { useQuery } from '@tanstack/react-query';
import { Bell, CheckCheck, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { notificationsApi, ticketsApi, type Notification } from '@/entities/api/client';
import { useMarkNotifications, useNotificationKeys } from '@/entities/notification/model/queries';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { toast } from '@/shared/ui/use-toast';

export function NotificationBell() {
  const [open,setOpen] = useState(false);
  const {unreadCount} = useNotifications();
  const keys = useNotificationKeys();
  const mark = useMarkNotifications();
  const navigate = useNavigate();
  const unread = unreadCount > 0;
  const list = useQuery({
    queryKey:[...keys.lists, unread, 1, ''],
    enabled:open && keys.enabled,
    queryFn:({signal})=>notificationsApi.getAll(1,20,unread,signal,''),
  });

  async function visit(item:Notification) {
    if (!item.read) mark.mutate(item.id);
    const data = item.data;
    if (data?.task_id) return navigate('/tasks/'+encodeURIComponent(data.task_id));
    try {
      const number = data?.number || (data?.ticket_id && (await ticketsApi.getById(data.ticket_id)).number);
      navigate(number ? '/tickets/'+encodeURIComponent(number) : '/notifications');
    } catch {
      toast({title:'Не удалось открыть заявку',variant:'destructive'});
    }
  }

  return <Menu.Root modal={false} open={open} onOpenChange={setOpen}>
    <Menu.Trigger className="shell-tool shell-bell" title="Уведомления"
      aria-label={'Уведомления, непрочитанных '+unreadCount}>
      <Bell size={20}/>{unread && <b>{unreadCount>99?'99+':unreadCount}</b>}
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Content className="shell-pop bell-feed" align="end" sideOffset={10} collisionPadding={10}>
        <Menu.Label>{unread?'Непрочитанные · '+unreadCount:'Последние уведомления'}</Menu.Label>
        {unread && <Menu.Item className="bell-mark" disabled={keys.pending}
          onSelect={event=>{event.preventDefault();mark.mutate(undefined);}}>
          <CheckCheck size={18}/>Отметить все прочитанными
        </Menu.Item>}
        {list.isError ? <Menu.Item onSelect={e=>{e.preventDefault();void list.refetch();}}>Повторить загрузку</Menu.Item>
          : list.isPending ? <p role="status">Загружаем…</p>
          : !list.data.items.length ? <p>Уведомлений пока нет</p>
          : list.data.items.slice(0,5).map(item=>{
            const title = item.data?.task_title || item.data?.ticket_title || item.title;
            return <Menu.Item key={item.id} className="bell-entry" disabled={keys.pending}
              onSelect={()=>void visit(item)}>
              <time>{new Date(item.created_at).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time>
              <strong>{title}</strong>
              {item.message && item.message!==title && <small>{item.message}</small>}
            </Menu.Item>;
          })}
        <Menu.Item asChild><Link to="/notifications">Все уведомления <ArrowRight size={16}/></Link></Menu.Item>
      </Menu.Content>
    </Menu.Portal>
  </Menu.Root>;
}
