import {ProjectPulse} from './ui/ProjectPulse';
import './day.css';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Bell, MessageCircle, Plus, FolderOpen, Ticket } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { ticketDirectory } from '@/entities/api/directories';
import { WorkQueue } from './ui/WorkQueue';
import { ActionLink } from '@/shared/ui/ActionButton';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { homeQueue } from './model/homeQueue';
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
  const reply=active.find(t=>t.status==='waiting');
  const current=staff?active.find(t=>t.assignee?.id===uid&&t.status==='in_progress'):reply??active.find(t=>t.status==='resolved');
  const date = new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
  const shortcuts = (
          <nav className="hd-panel hd-shortcuts">
            <header><h2>Быстрый доступ</h2></header>
            {staff ? <Link className="hd-mini" to="/tasks/new"><Plus size={17}/><span>Создать задачу</span><ArrowUpRight size={15}/></Link> :
            <Link className="hd-mini" to="/tickets"><Ticket size={17}/><span>Мои заявки</span><ArrowUpRight size={15}/></Link>}
            <Link className="hd-mini" to="/notifications"><Bell size={16}/><span>Уведомления</span>{unreadCount ? <b>{unreadCount}</b> : <ArrowUpRight size={15}/>}</Link>
            <Link className="hd-mini" to="/projects"><FolderOpen size={17}/><span>Проекты</span><ArrowUpRight size={15}/></Link>
            <Link className="hd-mini" to="/support"><MessageCircle size={16}/><span>Поддержка DIO Desk</span><ArrowUpRight size={15}/></Link>
          </nav>
  );
  return <div className="desk-section hd" data-staff={staff}>
    <SectionHeader title={staff?'Рабочий день':'Обзор обращений'} subtitle={date}>
      <ActionLink to="/tickets/new" state={{ticketOrigin:true}}><Plus size={17}/>Создать заявку</ActionLink>
    </SectionHeader>
    {feed.isError ? <button className="hd-panel" onClick={()=>void feed.refetch()}>Не удалось загрузить обращения. Повторить</button> :
      feed.isPending ? <p role="status">Загружаем обращения…</p> : <>


      {(current||!!unreadCount)&&<div className="day-focus">
        {current&&<Link state={{fromDashboard:true}} to={'/tickets/'+current.number+(!staff&&reply?'?tab=chat':'')}>
          <span>{staff?'Продолжить работу':reply?'Поддержка ждёт ответа':'Проверьте решение'}</span>
          <strong>{current.title}</strong><ArrowUpRight size={17}/>
        </Link>}
        {!!unreadCount&&<Link to="/notifications"><Bell size={16}/>Непрочитанные · {unreadCount}</Link>}
      </div>}
      <div className="hd-grid">
        <div className="hd-column">
          <WorkQueue tickets={active} uid={uid} staff={staff} support={support}/>
          <Changes key={uid} uid={uid} staff={staff} tickets={feed.data.items}/>
        </div>
        <aside>
          {staff && <PersonalDeadlines uid={uid}/>}
          <ProjectPulse tickets={active} uid={uid} staff={staff}/>
          {shortcuts}
        </aside>
      </div>
    </>}
  </div>;
}
