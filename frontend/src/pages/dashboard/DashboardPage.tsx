import { Pagination } from '@/shared/ui/Pagination';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, Plus, Search, MessagesSquare, ListChecks, Folder, Inbox, Clock3, ClipboardCheck, CheckCircle2, ArrowRight, UserRound } from 'lucide-react';
import { ticketsApi, projectsApi } from '@/entities/api/client';
import type { TicketListItem, Project } from '@/entities/types';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ActionLink } from '@/shared/ui/ActionButton';

import { ActivityChart } from './ui/ActivityChart';
import './dashboard.css';

const stateNames:Record<string,string> = {
  new:'Новая',open:'Открыта',closed:'Закрыта',in_progress:'В работе',pending_approval:'На согласовании',
  waiting:'Ожидает ответа',paused:'На паузе',reopened:'Переоткрыта',canceled:'Отменена',cancelled:'Отменена',
  resolved:'Решена',rejected:'Отклонена',
};
const queues = [
  {name:'Новые',status:'new', icon:Inbox, tone:'coral'},
  {name:'В работе',status:'in_progress', icon:Clock3, tone:'gold'},
  {name:'Ожидают ответа',status:'waiting', icon:MessagesSquare, tone:'rose'},
  {name:'На согласовании',status:'pending_approval', icon:ClipboardCheck, tone:'green'},
  {name:'Решены',status:'resolved', icon:CheckCircle2, tone:'green'},
] as const;
const team = queues.slice(0,4);
const client = [queues[2], queues[4], queues[0], queues[1]];

export default function DashboardPage() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('@/pages/new-ticket/NewTicketPage').catch(() => undefined);
    }, 350);
    return () => window.clearTimeout(timer);
  }, []);
  const user = useAuthStore(s => s.user);
  const staff = canViewTasks(user);
  const groups = staff ? team : client;
  const [day,setDay] = useState<Date|null>(null);
  const [page,setPage] = useState(1);
  const [total,setTotal] = useState(0);
  const navigate = useNavigate();
  const [query,setQuery] = useState('');
  const [retry,refresh] = useState(0);
  const [queue,setQueue] = useState(-1);
  const [counts,setCounts] = useState<(number|null)[]>([]);
  const [projects,setProjects] = useState<Project[]|null>();
  const [tickets,setTickets] = useState<TicketListItem[]|null>();
  const uid = user?.id || user?.user_id;
  useEffect(() => {
    if (!uid) return;
    let live = true;
    setCounts([]);
    setProjects(undefined);
    Promise.all(groups.map(q => ticketsApi.getAll(1,1,{status:q.status})
      .then(r => r.total_items).catch(() => null))).then(data => {if(live) setCounts(data)});
    (staff ? projectsApi.getAll(1,5) : projectsApi.getMyProjects('all',1,5))
      .then(r => {if(live) setProjects(r.items)}).catch(() => {if(live) setProjects(null)});
    return () => {live=false};
  },[uid,staff,retry,groups]);
  const current = groups[queue];
  const filter = current ? '?status='+current.status : staff ? '?assignee_id='+uid : '';
  function select(index:number, date:Date|null=null) {
    setDay(date);
    setPage(1);
    setQueue(index);
  }
  useEffect(() => {
    if(!uid) return;
    let live = true;
    setTickets(undefined);
    const filters = day ? {
      created_after:day.toISOString(),
      created_before:new Date(day.getFullYear(),day.getMonth(),day.getDate()+1,0,0,0,-1).toISOString()
    } : current ? {status:current.status} : staff ? {assignee_id:uid} : {};
    ticketsApi.getAll(page,7,filters)
      .then(r => {if(live) {setTickets(r.items);setTotal(r.total_items)}}).catch(() => {if(live) setTickets(null)});
    return () => {live=false};
  },[uid,current,staff,retry,day,page]);
  const retryButton = <button className="work-choice" onClick={()=>refresh(n=>n+1)}>Не удалось загрузить · Повторить</button>;
  return <main className="desk-section desk-work home-desk">
    <SectionHeader title={staff?'Обзор заявок':'Мои обращения'} subtitle={new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})}>
      <ActionLink to="/tickets/new" state={{ticketOrigin:true}}><Plus size={17}/>Создать заявку</ActionLink>
    </SectionHeader>
    <form className="work-row home-search" onSubmit={e=>{e.preventDefault();const term=query.trim().replace(/^#/,''); if(term) navigate(/^[a-zа-я0-9_]+-\d{2}-\d{8}$/i.test(term)?'/tickets/'+encodeURIComponent(term.toUpperCase()):'/tickets?search='+encodeURIComponent(term))}}>
      <input className="work-input flex-1" aria-label="Поиск заявок" placeholder="Номер или название заявки" value={query} onChange={e=>setQuery(e.target.value)}/>
      <button className="work-choice" disabled={!query.trim()}><Search size={16}/>Найти</button>
    </form>
    <div className="home-overview">
      <ActivityChart key={uid} selected={day} onPick={date=>select(-1,date)}/>
      <div className="home-groups">
        {groups.map((q,i)=><button key={q.status} aria-pressed={i===queue} onClick={()=>select(queue===i?-1:i)}
          className="home-tile" data-tone={q.tone}>
          <span><i><q.icon size={21}/></i><ArrowRight size={17}/></span>
          <strong>{counts[i] ?? (counts[i]===null?'—':'…')}</strong>
          <span>{q.name}</span>
        </button>)}
      </div>
    </div>
    {counts.includes(null) && retryButton}
    <div className="work-split">
      <section className="work-panel">
        <div className="work-row mb-4"><h2 aria-live="polite">{day ? 'Созданы '+day.toLocaleDateString('ru-RU',{day:'numeric', month:'long'}) :
            current?.name ?? (staff?'Назначены мне':'Последние обращения')}</h2>
          {(current || day) && <button className="work-choice" onClick={()=>select(-1)}><UserRound size={15}/>{staff?'Назначены мне':'Все обращения'}</button>}
          {!day && <Link className="work-choice" to={'/tickets'+filter}>Открыть список <ArrowUpRight size={16}/></Link>}
        </div>
        {tickets===null?retryButton:!tickets?'Загрузка…':!tickets.length?<p className="work-muted">Здесь пока нет заявок.</p>:tickets.map(t=>
          <Link key={t.id} className="work-link" to={'/tickets/'+encodeURIComponent(t.number)}>
            <span><small className="work-muted block"><b className="home-state" data-status={t.status}>{stateNames[t.status] ?? t.status}</b> {t.number} · {new Date(t.updated_at).toLocaleDateString('ru-RU')}</small>{t.title}</span>
            {String(t.priority)==='critical' && <strong className="text-red-500 text-sm">Критическая</strong>}<ChevronRight size={16}/>
          </Link>)}
        {tickets && <Pagination page={page} totalPages={Math.ceil(total/7)} onChange={setPage} label="Страницы заявок" />}
      </section>
      <aside className="work-stack">
        <Link className="home-focus" to={staff ? '/tasks' : '/tickets?status=waiting'}>
          {staff ? <ListChecks/> : <MessagesSquare/>}
          <span><strong>{staff?'Перейти к задачам':'Ожидают ответа'}</strong>
          <small>{staff?'Доска и список задач':'Проверьте вопросы от поддержки'}</small></span><ChevronRight size={17}/>
        </Link>
        <section className="work-panel">
          <div className="work-row mb-4"><h2>{staff?'Проекты':'Мои проекты'}</h2><Link to="/projects" className="work-choice">Все проекты</Link></div>
          {projects===null?retryButton:!projects?'Загрузка…':!projects.length?'Нет доступных проектов':projects.map(project=>
            <Link className="work-link" key={project.id} state={{fromDashboard:true}} to={'/projects/'+project.id}><Folder size={17}/><span className="flex-1">{project.name}</span><ChevronRight size={15}/></Link>)}
        </section>
        <nav className="work-panel">
          <Link className="work-link" to="/support"><MessagesSquare size={18}/>Поддержка DIO Desk</Link>
        </nav>
      </aside>
    </div>
  </main>;
}
