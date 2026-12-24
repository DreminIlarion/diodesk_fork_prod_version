import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Bell, MessageCircle, Plus, FolderOpen, ListChecks, Ticket, Compass } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { ticketDirectory } from '@/entities/api/directories';
import { STATUS_MAP } from '@/entities/ticket/presentation';
import { ActionLink } from '@/shared/ui/ActionButton';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { elapsed, homeQueue } from './model/homeQueue';
import { PersonalDeadlines } from './ui/PersonalDeadlines';
import { Changes } from './ui/Changes';
import './home.css';

export default function DashboardPage() {
  const user = useAuthStore(s=>s.user);
  const uid = user?.id || user?.user_id || '';
  const staff = canViewTasks(user);
  const support = staff && (user?.roles ?? [user?.role]).some(r=>r==='admin'||r==='support_agent'||r==='support_manager');
  const {unreadCount} = useNotifications();

  const feed = useQuery({...ticketDirectory,enabled:!!uid,refetchInterval:60000});
  const {active} = homeQueue(feed.data?.items ?? [],staff,uid);
  const needsReply = active.filter(t=>t.status==='waiting');
  const solved = active.filter(t=>t.status==='resolved');

  const oldest = active[active.length-1];
  const followUp = !staff && !needsReply.length && !solved.length && oldest &&
    Date.now()-Date.parse(oldest.updated_at)>=3*86400000;
  const first = staff ? active[0] : needsReply[0] || solved[0] || (followUp ? oldest : active[0]);
  const reason = !first ? '' : staff ?
    first.priority==='critical' ? 'Критическая заявка' : first.status==='reopened' ? 'Повторно открытая заявка' :
    !first.assignee ? 'Ожидает назначения' : 'Проверьте ход работы' :
    first.status==='waiting' ? 'Проверьте вопрос от поддержки' :
    first.status==='resolved' ? 'Проверьте предложенное решение' : followUp ? 'Дольше всего без обновлений' : 'Последнее изменение по открытому обращению';
  const date = new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
  return <div className="desk-section hd">
    <SectionHeader title={staff?'Рабочий день':'Главная'} subtitle={date}>
      <ActionLink to="/tickets/new" state={{ticketOrigin:true}}><Plus size={17}/>Создать заявку</ActionLink>
    </SectionHeader>
    {feed.isError ? <button className="hd-panel" onClick={()=>void feed.refetch()}>Не удалось загрузить обращения. Повторить</button> :
      feed.isPending ? <p role="status">Загружаем обращения…</p> : <>


        {first ? <section className="hd-focus" data-urgent={first.priority==='critical'}>
        <div><small><Compass size={17}/>{reason} · {first.number}</small>
          <h2>{first.title}</h2>
          <p>{[first.project?.name || first.counterparty?.name,STATUS_MAP[first.status]?.label].filter(Boolean).join(" · ")} · Обновлено {elapsed(first.updated_at)} назад</p>
        </div>
        <Link to={'/tickets/'+encodeURIComponent(first.number)+(support?'?tab=manage':followUp || (!staff && first.status==='waiting')?'?tab=chat':'')}>
          {support?'Открыть управление':followUp?'Уточнить в чате':!staff && first.status==='waiting'?'Перейти в чат':'Открыть заявку'} <ArrowUpRight size={17}/>
        </Link>
      </section> : <section className="hd-panel"><h2>Открытых обращений нет</h2><p>Закрытые обращения доступны в разделе «Заявки».</p></section>}
      <div className="hd-grid">
        <div className="hd-column">
          <Changes key={uid} uid={uid} staff={staff} tickets={feed.data.items}/>
        </div>
        <aside>
          {staff && <PersonalDeadlines/>}
          <nav className="hd-panel hd-shortcuts">
            <header><h2>Быстрый доступ</h2></header>
            <Link className="hd-mini" to="/tickets"><Ticket size={17}/><span>Заявки</span><ArrowUpRight size={15}/></Link>
            {staff && <Link className="hd-mini" to="/tasks?view=list"><ListChecks size={17}/><span>Мои задачи</span><ArrowUpRight size={15}/></Link>}
            <Link className="hd-mini" to="/notifications"><Bell size={16}/><span>Уведомления</span><b>{unreadCount}</b></Link>
            <Link className="hd-mini" to="/projects"><FolderOpen size={17}/><span>Проекты</span><ArrowUpRight size={15}/></Link>
            <Link className="hd-mini" to="/support"><MessageCircle size={16}/><span>Поддержка DIO Desk</span><ArrowUpRight size={15}/></Link>
          </nav>
        </aside>
      </div>
    </>}
  </div>;
}
