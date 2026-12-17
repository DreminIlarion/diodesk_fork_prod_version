import { Fragment } from 'react';
import { ArrowUpRight, Bell, Check, CheckCheck, ChevronLeft, ChevronRight, CircleAlert,
  Loader2, MessageSquare, RefreshCw, Ticket, UserPlus } from 'lucide-react';
import type { Notification } from '@/entities/api/client';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useNotificationFeed } from './useNotificationFeed';
import './notifications.css';

const kinds: Record<string, [typeof Bell, string, string]> = {
  ticket_created: [Ticket, 'Новая заявка', 'gold'],
  ticket_assigned: [UserPlus, 'Назначение', 'purple'],
  ticket_status_changed: [RefreshCw, 'Изменение статуса', 'blue'],
  comment_added: [MessageSquare, 'Комментарий', 'green'],
  ticket_commented: [MessageSquare, 'Комментарий', 'green'],
  ticket_resolved: [Check, 'Решение заявки', 'green'],
  ticket_closed: [Check, 'Закрытие заявки', 'green'],
};

function dayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Сегодня';
  today.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Вчера';
  return date.toLocaleDateString('ru-RU', {day:'numeric', month:'long', year:'numeric'});
}

type Feed = ReturnType<typeof useNotificationFeed>;

function EventRow({item, feed}: {item: Notification; feed: Feed}) {
  const [Icon, kind, tone] = kinds[item.type] ?? [Bell, 'Уведомление', 'gold'];
  const number = item.data?.number;
  const linked = Boolean(number || item.data?.ticket_id);
  const name = item.data?.ticket_title;
  const date = new Date(item.created_at);
  const reading = feed.busy === item.id || feed.busy === 'all';
  const content = <>
    <span className="nf-icon" data-tone={tone}><Icon size={20}/></span>
    <span className="nf-copy">
      <span className="nf-meta">
        {!item.read && <span className="nf-dot" aria-label="Не прочитано"/>}
        <span>{kind}</span>
        {number && <span className="nf-number">#{number}</span>}
        <time dateTime={item.created_at} title={date.toLocaleString('ru-RU')}>
          {date.toLocaleTimeString('ru-RU',{hour:'2-digit', minute:'2-digit'})}
        </time>
      </span>
      <strong>{name || item.title}</strong>
      {item.message && !(name && item.type === 'ticket_created') && <span className="nf-description">{item.message}</span>}
    </span>
    {linked && <ArrowUpRight className="nf-arrow" size={18}/>}
  </>;
  return <article className="nf-row" data-unread={!item.read}>
    {linked ? <button className="nf-event" disabled={!!feed.busy} onClick={() => feed.open(item)}
      title="Открыть заявку">{content}</button> : <div className="nf-event">{content}</div>}
    {!item.read ? <button className="nf-read" disabled={!!feed.busy} onClick={() => feed.mark(item)}
      title="Отметить прочитанным" aria-label={'Отметить прочитанным — ' + (name || item.title)}>
      {reading ? <Loader2 className="animate-spin" size={16}/> : <Check size={17}/>}Прочитать
    </button> : <span className="nf-done"><CheckCheck size={17}/>Прочитано</span>}
  </article>;
}

export default function NotificationsPage() {
  const feed = useNotificationFeed();
  const {items, page, pages, loading, busy, unread, unreadCount, failed} = feed;
  return <div className="desk-section nf-page">
    <SectionHeader title="Уведомления" subtitle="Заявки, назначения и комментарии">
      <button onClick={feed.refresh} disabled={loading || !!busy} aria-label="Обновить уведомления" title="Обновить">
        <RefreshCw className={loading ? 'animate-spin' : ''} size={17}/>
      </button>
      <ActionButton variant="save" onClick={() => feed.mark()} disabled={!unreadCount || !!busy || loading}>
        {busy === 'all' ? <Loader2 className="animate-spin" size={17}/> : <CheckCheck size={18}/>}
        Прочитать все
      </ActionButton>
    </SectionHeader>
    <div role="group" aria-label="Показать уведомления" className="nf-tabs">
      {[false,true].map(value => <button key={String(value)} aria-pressed={unread === value}
        disabled={!!busy} onClick={() => unread !== value && feed.select(value)}>
        {value ? 'Непрочитанные' : 'Все'}
        {(value || feed.total != null) && <b>{value ? unreadCount : feed.total}</b>}
      </button>)}
    </div>
    <div className="nf-feed" aria-busy={loading}>
      {failed ? <div className="nf-empty" role="alert"><CircleAlert/>Не удалось загрузить уведомления
        <button className="nf-read" onClick={feed.refresh}>Попробовать снова</button></div> :
        !items.length ? <div className="nf-empty" role="status">{loading ?
          <><Loader2 className="animate-spin"/>Загружаем уведомления…</> :
          unread ? <><CheckCheck/>Все уведомления прочитаны<button className="nf-read" onClick={() => feed.select(false)}>Показать все</button></> :
          <><Bell/>Пока нет уведомлений</>}</div> :
        items.map((item,index) => {
          const day = dayLabel(item.created_at);
          return <Fragment key={item.id}>
            {(!index || day !== dayLabel(items[index-1].created_at)) && <h2>{day}</h2>}
            <EventRow item={item} feed={feed}/>
          </Fragment>;
        })}
    </div>
    {!failed && pages > 1 && <nav className="nf-pages" aria-label="Страницы уведомлений">
      <button disabled={page === 1 || loading || !!busy} onClick={() => feed.select(unread,page-1)} aria-label="Предыдущая страница"><ChevronLeft size={18}/></button>
      {page} из {pages}
      <button disabled={page === pages || loading || !!busy} onClick={() => feed.select(unread,page+1)} aria-label="Следующая страница"><ChevronRight size={18}/></button>
    </nav>}
  </div>;
}
