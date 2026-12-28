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
  const projects = new Map<string,{name:string;count:number}>();
  for (const ticket of active) {
    if (!ticket.project?.id) continue;
    const {id,name} = ticket.project;
    projects.set(id,{name,count:(projects.get(id)?.count ?? 0)+1});
  }
  const date = new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
  const shortcuts = (
          <nav className="hd-panel hd-shortcuts">
            <header><h2>Быстрый доступ</h2></header>
            {staff ? <Link className="hd-mini" to="/tasks/new"><Plus size={17}/><span>Создать задачу</span><ArrowUpRight size={15}/></Link> :
            <Link className="hd-mini" to="/tickets"><Ticket size={17}/><span>Мои заявки</span><ArrowUpRight size={15}/></Link>}
            <Link className="hd-mini" to="/notifications"><Bell size={16}/><span>Уведомления</span>{unreadCount ? <b>{unreadCount}</b> : <ArrowUpRight size={15}/>}</Link>
            <Link className="hd-mini" to="/projects"><FolderOpen size={17}/><span>Проекты</span><ArrowUpRight size={15}/></Link>
            <Link className="hd-mini" to="/support"><MessageCircle size={16}/><span>Поддержка DIO Desk</span><ArrowUpRight size={15}/></Link>
            {!!projects.size && <div className="hq-projects">
              <small>Открытые заявки по проектам</small>
              {[...projects].sort((a,b)=>b[1].count-a[1].count).slice(0,3).map(([id,{name,count}])=><Link className="hd-mini" key={id} state={{fromDashboard:true}} to={'/projects/'+id}>
                <FolderOpen size={16}/><span>{name}</span><b>{count}</b>
              </Link>)}
            </div>}
          </nav>
  );
  return <div className="desk-section hd" data-staff={staff}>
    <SectionHeader title={staff?'Рабочий день':'Обзор обращений'} subtitle={date}>
      <ActionLink to="/tickets/new" state={{ticketOrigin:true}}><Plus size={17}/>Создать заявку</ActionLink>
    </SectionHeader>
    {feed.isError ? <button className="hd-panel" onClick={()=>void feed.refetch()}>Не удалось загрузить обращения. Повторить</button> :
      feed.isPending ? <p role="status">Загружаем обращения…</p> : <>


      <div className="hd-grid">
        <div className="hd-column">
          <WorkQueue tickets={active} uid={uid} staff={staff} support={support}/>
          <Changes key={uid} uid={uid} staff={staff} tickets={feed.data.items}/>
        </div>
        <aside>
          {staff && <PersonalDeadlines/>}
          {shortcuts}
        </aside>
      </div>
    </>}
  </div>;
}
