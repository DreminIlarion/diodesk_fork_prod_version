import { canViewTasks } from '@/entities/session/model/taskAccess';
import { Pagination } from '@/shared/ui/Pagination';
import { NotificationSettings } from './NotificationSettings';
import { Settings2 } from 'lucide-react';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
import { useQuery } from '@tanstack/react-query';
import { companyDirectory } from '@/entities/api/directories';
import { useAuthStore } from '@/entities/session/model/authStore';
import { Fragment, useState } from 'react';
import { ArrowUpRight, Bell, Check, CheckCheck, CircleAlert,
  Loader2, MessageSquare, RefreshCw, Ticket, UserPlus } from 'lucide-react';
import type { Notification } from '@/entities/api/client';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useNotificationFeed } from './useNotificationFeed';
import './notifications.css';

const kinds: Record<string, [typeof Bell, string, string]> = {
  system: [Bell, 'Системное уведомление', 'gold'],
  task_assigned: [UserPlus, 'Вам назначили задачу', 'purple'],
  task_review_requested: [Bell, 'Ждёт вашей проверки', 'gold'],
  task_approved: [Check, 'Задачу приняли', 'green'],
  task_returned: [RefreshCw, 'Вернули на доработку', 'gold'],
  task_testing: [RefreshCw, 'Передали на тестирование', 'blue'],
  ticket_created: [Ticket, 'Новая заявка', 'gold'],
  ticket_assigned: [UserPlus, 'Назначение', 'purple'],
  ticket_status_changed: [RefreshCw, 'Изменение статуса', 'blue'],
  comment_added: [MessageSquare, 'Комментарий', 'green'],
  ticket_commented: [MessageSquare, 'Комментарий', 'green'],
  ticket_resolved: [Check, 'Решение заявки', 'green'],
  ticket_closed: [Check, 'Закрытие заявки', 'green'],
};

const events = [
  ['ticket_created','Новые заявки'], ['ticket_assigned','Назначение заявки'],
  ['ticket_status_changed','Изменения статуса заявки'], ['comment_added','Комментарии'],
  ['task_assigned','Назначение задачи'], ['task_review_requested','Запросы на проверку'],
  ['task_approved','Приёмка задач'], ['task_returned','Возврат на доработку'],
  ['task_testing','Тестирование'], ['system','Системные уведомления'],
];

function dayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Сегодня';
  today.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Вчера';
  return date.toLocaleDateString('ru-RU', {day:'numeric', month:'long', year:'numeric'});
}

type Feed = ReturnType<typeof useNotificationFeed>;

function EventRow({item, feed, companyName}: {item: Notification; feed: Feed; companyName?:string}) {
  const [Icon, kind, tone] = kinds[item.type] ?? [Bell, 'Уведомление', 'gold'];
  const number = item.data?.number;
  const linked = Boolean(item.data?.task_id || number || item.data?.ticket_id);
  const name = item.data?.task_title || item.data?.ticket_title;
  const date = new Date(item.created_at);
  const reading = feed.busy === item.id || feed.busy === 'all';
  const content = <>
    <span className="nf-icon" data-tone={tone}><Icon size={20}/></span>
    <span className="nf-copy">
      <span className="nf-meta">
        {!item.read && <span className="nf-dot" aria-label="Не прочитано"/>}
        <span>{kind}</span>
        {companyName && <span className="nf-company" title={companyName}>{companyName}</span>}
        {number && <span className="nf-number">#{number}</span>}
        <time dateTime={item.created_at} title={date.toLocaleString('ru-RU')}>
          {date.toLocaleTimeString('ru-RU',{hour:'2-digit', minute:'2-digit'})}
        </time>
      </span>
      <strong>{name || item.title}</strong>
      {!item.data?.task_id && item.message && !(name && item.type === 'ticket_created') && <span className="nf-description">{item.message}</span>}
    </span>
    {linked && <ArrowUpRight className="nf-arrow" size={18}/>}
  </>;
  return <article className="nf-row" data-unread={!item.read}>
    {linked ? <button className="nf-event" disabled={!!feed.busy} onClick={() => feed.open(item)}
      title={item.data?.task_id ? 'Открыть задачу' : 'Открыть заявку'}>{content}</button> : <div className="nf-event">{content}</div>}
    {!item.read ? <button className="nf-read" disabled={!!feed.busy} onClick={() => feed.mark(item)}
      title="Отметить прочитанным" aria-label={'Отметить прочитанным — ' + (name || item.title)}>
      {reading ? <Loader2 className="animate-spin" size={16}/> : <Check size={17}/>}Прочитать
    </button> : <span className="nf-done"><CheckCheck size={17}/>Прочитано</span>}
  </article>;
}

export default function NotificationsPage() {
  const user = useAuthStore(s=>s.user);
  const support = (user?.roles ?? [user?.role]).some(r=>['admin','support_agent','support_manager'].includes(r ?? ''));
  const [scope,setScope] = useEntryState('notifications-scope-'+(user?.id ?? user?.user_id),'');
  const company = support ? scope : '';
  const [settings,showSettings] = useState(false);
  return <NotificationView settings={settings} showSettings={showSettings} company={company} setScope={setScope} support={support}/>;
}

function NotificationView({company,setScope,support,settings,showSettings}:{settings:boolean;showSettings:(next:boolean)=>void;company:string;setScope:(id:string)=>void;support:boolean}) {
  const companies = useQuery({...companyDirectory,enabled:support});

  const names = new Map(companies.data?.items.map(c=>[c.id,c.name]));
  const tasks = useAuthStore(state=>canViewTasks(state.user));
  const [chosen,setChosen] = useEntryState<string[]>('notification-types',[]);
  const options = events.filter(([type])=>tasks || !type.startsWith('task_'));
  const types = options.map(([type])=>type).filter(type=>chosen.includes(type));
  const feed = useNotificationFeed(company,types);
  const {items, page, pages, loading, busy, unread, unreadCount, failed} = feed;
  return <div className="desk-section nf-page">
    <SectionHeader title="Уведомления" subtitle={support ? 'Заявки, задачи и результаты проверки' : 'Заявки и сообщения'}>
      <ActionButton onClick={()=>showSettings(!settings)}><Settings2 size={17}/>{settings?'К уведомлениям':'Настроить'}</ActionButton>
      {!settings && <><button onClick={feed.refresh} disabled={loading || !!busy} aria-label="Обновить уведомления" title="Обновить">
        <RefreshCw className={loading ? 'animate-spin' : ''} size={17}/>
      </button>
      <ActionButton variant="save" onClick={() => feed.mark()} disabled={!unreadCount || !!busy || loading}>
        {busy === 'all' ? <Loader2 className="animate-spin" size={17}/> : <CheckCheck size={18}/>}
        {types.length ? 'Прочитать по фильтру' : company ? 'Прочитать по контрагенту' : 'Прочитать все'}
      </ActionButton></>}
    </SectionHeader>
    {settings ? <NotificationSettings key={company} scope={company} setScope={setScope}/> : <>
    <div className="nf-filters">
      <strong>События</strong>
      <FilterDropdown multiple label="Все типы событий" value={types} onChange={setChosen}
        options={options.map(([value,label])=>{
          const Icon = kinds[value][0];
          return {value,label,icon:<Icon size={16}/>};
        })}/>
      {support && <>
      <strong>Контрагент</strong><FilterDropdown searchable label="Все контрагенты" placeholder="Все контрагенты"
        value={company} loading={companies.isPending}
        options={(companies.data?.items ?? []).map(c=>({value:c.id,label:c.name}))}
        onChange={setScope}/>
      {companies.isError && <button onClick={()=>void companies.refetch()}>Повторить загрузку контрагентов</button>}
      </>}
      {(!!company || !!types.length) && <button className="nf-read" onClick={()=>{setChosen([]);setScope('');}}>Сбросить фильтры</button>}
    </div>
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
          unread ? <><CheckCheck/>{types.length || company ? 'Нет непрочитанных по фильтру' : 'Все уведомления прочитаны'}<button className="nf-read" onClick={() => feed.select(false)}>Показать все</button></> :
          <><Bell/>{types.length || company ? 'По фильтру нет уведомлений' : 'Пока нет уведомлений'}</>}</div> :
        items.map((item,index) => {
          const day = dayLabel(item.created_at);
          return <Fragment key={item.id}>
            {(!index || day !== dayLabel(items[index-1].created_at)) && <h2>{day}</h2>}
            <EventRow item={item} feed={feed} companyName={support ? names.get(item.data?.counterparty_id) : undefined}/>
          </Fragment>;
        })}
    </div>
    {!failed && <Pagination page={page} totalPages={pages} onChange={p => feed.select(unread,p)} disabled={loading || !!busy} label="Страницы уведомлений" />}
    </>}
  </div>;
}
