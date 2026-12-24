import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Bell, ChevronRight, MessageCircle, Plus, Search } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { ticketDirectory } from '@/entities/api/directories';
import { STATUS_MAP } from '@/entities/ticket/presentation';
import { ActionLink } from '@/shared/ui/ActionButton';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { useEntryState } from '@/shared/hooks/useEntryState';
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
  const [tab,setTab] = useEntryState('home-tab-'+uid,0);
  const [query,setQuery] = useEntryState('home-search-'+uid,'');
  const [limit,setLimit] = useEntryState('home-limit-'+uid,7);
  const feed = useQuery({...ticketDirectory,enabled:!!uid,refetchInterval:60000});
  const {groups,active,recent} = homeQueue(feed.data?.items ?? [],staff,uid);
  const term = query.trim().replace(/^#/,'').toLowerCase();
  const selected = groups[tab] || groups[0];
  const rows = term ? recent.filter(t=>[t.title,t.number,t.project?.name,t.counterparty?.name]
    .some(field=>field?.toLowerCase().includes(term))) : selected.rows;
  const needsReply = active.filter(t=>t.status==='waiting');
  const solved = active.filter(t=>t.status==='resolved');

  const oldest = active[active.length-1];
  const followUp = !staff && !needsReply.length && !solved.length && oldest &&
    Date.now()-Date.parse(oldest.updated_at)>=3*86400000;
  const first = staff ? active[0] : needsReply[0] || solved[0] || (followUp ? oldest : active[0]);
  const projectRows = new Map<string,{name:string;count:number}>();
  for (const t of active) {
    if (!t.project) continue;
    const row = projectRows.get(t.project.id) || {name:t.project.name,count:0};
    row.count++;
    projectRows.set(t.project.id,row);
  }
  const projects = [...projectRows].sort((a,b)=>b[1].count-a[1].count);
  const reason = !first ? '' : staff ?
    first.priority==='critical' ? 'Критическая заявка' : first.status==='reopened' ? 'Повторно открытая заявка' :
    !first.assignee ? 'Дольше всего без обновлений среди неназначенных' : 'Проверьте ход работы' :
    first.status==='waiting' ? 'Проверьте вопрос от поддержки' :
    first.status==='resolved' ? 'Проверьте предложенное решение' : followUp ? 'Дольше всего без обновлений' : 'Последнее изменение по открытому обращению';
  const date = new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
  return <div className="desk-section hd">
    <SectionHeader title={staff?'Рабочий день':'Главная'} subtitle={date}>
      <ActionLink to="/tickets/new" state={{ticketOrigin:true}}><Plus size={17}/>Создать заявку</ActionLink>
    </SectionHeader>
    {feed.isError ? <button className="hd-panel" onClick={()=>void feed.refetch()}>Не удалось загрузить обращения. Повторить</button> :
      feed.isPending ? <p role="status">Загружаем обращения…</p> : <>
      <div className="hd-grid">
        <div className="hd-column">
          <Changes key={uid} uid={uid} staff={staff} tickets={feed.data.items}/>
        {first ? <section className="hd-focus" data-urgent={first.priority==='critical'}>
        <div><small>{reason} · {first.number}</small>
          <h2>{first.title}</h2>
          <p>{[first.project?.name || first.counterparty?.name,STATUS_MAP[first.status]?.label].filter(Boolean).join(" · ")} · Обновлено {elapsed(first.updated_at)} назад</p>
        </div>
        <Link to={'/tickets/'+encodeURIComponent(first.number)+(support?'?tab=manage':followUp || (!staff && first.status==='waiting')?'?tab=chat':'')}>
          {support?'Открыть управление':followUp?'Уточнить в чате':!staff && first.status==='waiting'?'Перейти в чат':'Открыть заявку'} <ArrowUpRight size={17}/>
        </Link>
      </section> : <section className="hd-panel"><h2>Открытых обращений нет</h2><p>История доступна во вкладке «Все обращения».</p></section>}
        <details className="hd-panel hd-search-panel">
          <summary>Найти заявку и открыть чат</summary>
          <header><h2>{staff?'Заявки поддержки':'Мои обращения'}</h2><Link to="/tickets">К заявкам <ArrowUpRight size={15}/></Link></header>
          <label className="hd-search"><Search size={17}/><input aria-label="Поиск по всем обращениям" type="search"
            placeholder="Номер, название или проект" value={query} onChange={e=>{setQuery(e.target.value);setLimit(7);}}/></label>
          <div className="hd-tabs">{groups.map((g,i)=><button key={g.label} aria-pressed={!term && selected===g}
            onClick={()=>{setTab(i);setQuery('');setLimit(7);}}>{g.label} <b>{g.rows.length}</b></button>)}</div>
          {term && <p>Найдено во всех обращениях · {rows.length}</p>}
          {!rows.length && <p>{term?'Проверьте название или номер.':'Здесь пока нет обращений.'}</p>}
          {rows.slice(0,limit).map(t=>{
            const url = '/tickets/'+encodeURIComponent(t.number);
            const person = t.assignee?.full_name || t.assignee?.username || (t.assignee?'Назначен':'Без исполнителя');
            return <div className="hd-row" key={t.id}>
              <Link to={url} className="hd-title">
                <small>{t.number} · {[staff && t.counterparty?.name,t.project?.name].filter(Boolean).join(' / ') || 'Без проекта'}</small>
                <strong>{t.title}</strong>
                <small>{staff && person+' · '}Обновлено {elapsed(t.updated_at)} назад</small>
              </Link>
              <span className="hd-status" data-status={t.status}>{t.priority==='critical' && <b className="hd-warn">Критическая · </b>}{STATUS_MAP[t.status]?.label || t.status}</span>
              <Link className="hd-chat" title={'Чат · '+t.number} to={url+'?tab=chat'}><MessageCircle size={16}/>Чат</Link>
            </div>;
          })}
          {rows.length>limit && <button className="hd-more" onClick={()=>setLimit(limit+10)}>Показать ещё · осталось {rows.length-limit}</button>}
        </details>
        </div>
        <aside>
          {staff && <PersonalDeadlines/>}
          <nav className="hd-panel hd-shortcuts">
            <header><h2>Быстрый доступ</h2></header>
            {staff && <Link className="hd-mini" to="/tasks?view=list"><span>Мои задачи</span><ArrowUpRight size={15}/></Link>}
            <Link className="hd-mini" to="/notifications"><Bell size={16}/><span>Уведомления</span><b>{unreadCount}</b></Link>
            <Link className="hd-mini" to="/projects"><span>Проекты</span><ArrowUpRight size={15}/></Link>
            <Link className="hd-mini" to="/support"><MessageCircle size={16}/><span>Поддержка DIO Desk</span><ArrowUpRight size={15}/></Link>
          </nav>
          <section className="hd-panel">
            <header><h2>Проекты с обращениями</h2><Link to="/projects">Все проекты</Link></header>
            {projects.slice(0,5).map(([id,row])=><Link className="hd-mini" key={id} to={staff?'/projects/'+id:'/tickets?project_id='+id} state={{fromDashboard:true}}>
              <span>{row.name}</span><b>{row.count}</b><ChevronRight size={16}/>
            </Link>)}
            {!projects.length && <p>Нет открытых обращений с проектом.</p>}
          </section>
        </aside>
      </div>
    </>}
  </div>;
}
