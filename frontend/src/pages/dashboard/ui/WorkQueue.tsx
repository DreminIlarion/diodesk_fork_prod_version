import { WorkTime } from '@/entities/ticket/ui/WorkTime';
import { Inbox, ArrowUpRight, ChevronRight, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import type { TicketListItem } from '@/entities/types';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { elapsed } from '../model/homeQueue';
import './workQueue.css';

interface Props {
  tickets: TicketListItem[];
  uid: string;
  staff: boolean;
  support: boolean;
}

export function WorkQueue({tickets, uid, staff, support}: Props) {
  const groups = staff ? ['На мне', 'Без исполнителя', 'У коллег'] : ['Ждут вашего ответа', 'Проверить решение', 'У поддержки'];
  const bucket = (t: TicketListItem) => staff
    ? t.assignee?.id === uid ? 0 : !t.assignee ? 1 : 2
    : t.status === 'waiting' ? 0 : t.status === 'resolved' ? 1 : 2;
  const counts = [0,0,0];
  for (const ticket of tickets) counts[bucket(ticket)]++;
  const [view, setView] = useEntryState('home-work-'+uid+'-'+staff, {filter:staff&&counts[0]?0:-1,limit:3});
  const running=tickets.filter(t=>staff&&t.assignee?.id===uid&&t.status==='in_progress');
  const filter = view.filter===3&&running.length ? 3 : counts[view.filter] ? view.filter : -1;
  const [recent,setRecent] = useEntryState('home-recent-'+uid,false);
  const filtered = filter===3 ? running : filter === -1 ? tickets : tickets.filter(t=>bucket(t)===filter);
  const workingFirst = (t:TicketListItem)=>Number(t.status==='in_progress');
  const rows = recent ? [...filtered].sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at)) : staff && filter===0 ? [...filtered].sort((a,b)=>workingFirst(b)-workingFirst(a)) : filtered;
  const choose = (index:number) => setView({filter:filter===index ? -1 : index,limit:3});

  const content = <>
    {staff && <header>
      <h2><Inbox/>Очередь поддержки</h2>
      <Link to="/tickets">Все заявки <ArrowUpRight size={15}/></Link>
    </header>}
    {!tickets.length ? <p>{staff?'В очереди нет активных заявок.':'Открытых заявок пока нет.'}</p> : <>
      {staff&&<div className="hq-staff">
        {!!running.length&&<button className="hq-running" aria-pressed={filter===3} onClick={()=>choose(3)}>У меня в работе · {running.length}</button>}
        <Link to="/analytics?section=work">Время по карточкам ↗</Link>
      </div>}
      <div className="hq-overview">
        <button className="hq-ring" type="button" aria-label={'Все открытые заявки · '+tickets.length} onClick={()=>choose(-1)}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {counts.map((count,i)=>{
              const length = count*100/tickets.length;
              const start = counts.slice(0,i).reduce((a,b)=>a+b,0)*100/tickets.length;
              const gap = count===tickets.length ? 0 : Math.min(1.1,length/3);
              return count>0 && <circle key={i} data-group={i} opacity={filter===-1||filter===i||(filter===3&&i===0)?1:.22}
                cx="60" cy="60" r="52" pathLength="100" strokeDasharray={String(length-gap)+' 100'}
                strokeDashoffset={-start-gap/2}/>;
            })}
          </svg>
          <b>{tickets.length}</b><span>Всего</span>
        </button>
        <div className="hq-chart" role="group" aria-label="Фильтр заявок">
          {groups.map((label,i)=><button type="button" key={label} data-group={i} disabled={!counts[i]}
            aria-pressed={filter===i} onClick={()=>choose(i)}>
            <i/><span>{label}</span><b>{counts[i]}</b><ChevronRight size={16}/>
          </button>)}
        </div>
      </div>
      <div className="hq-tools">
        <div role="group" aria-label="Сортировка заявок">
          {['Сначала важные','Недавние'].map((label,i)=>
            <button type="button" key={label} aria-pressed={recent===!!i}
              onClick={()=>{setRecent(!!i);setView({filter,limit:3})}}>{label}</button>)}
        </div>
        {filter!==-1 && <button className="hq-reset" onClick={()=>choose(-1)}>Сбросить фильтр</button>}
      </div>
      {rows.slice(0,view.limit).map(t=>{
        const reply = !staff && t.status==='waiting';
        const check = !staff && t.status==='resolved';
        const context = staff ? t.counterparty?.name || t.project?.name : t.project?.name;
        const resume = staff && t.assignee?.id===uid && t.status==='in_progress';
        const action = resume?'Продолжить':reply?'Ответить':check?'Проверить':support && !t.assignee && ['open','waiting','in_progress','reopened','resolved'].includes(t.status)?'Назначить':'Открыть';
        const target = reply?'?tab=chat':support && !resume ?'?tab=manage':'';
        return <Link key={t.id} className="hq-row" to={'/tickets/'+encodeURIComponent(t.number)+target}
          state={{fromDashboard:true}}>
          <span>
            <small className="hq-context">{staff && t.priority==='critical' && <b>Критическая</b>}<span>#{t.number}</span>{context && ' · '+context}</small>
            <strong>{t.title}</strong>
            <small className="hq-info"><TicketBadge kind="status" value={t.status} compact/><span>Обновлено {elapsed(t.updated_at)} назад</span></small>
            <WorkTime ticket={t} compact mine={staff && t.assignee?.id===uid?t.my_work_seconds:null}/>
          </span>
          <span className="hq-action" data-attention={resume||reply||check||action==='Назначить'}>{reply && <MessageCircle size={15}/>}{action}<ChevronRight size={15}/></span>
        </Link>;
      })}
      {rows.length>3 && <button className="hd-more" onClick={()=>setView({filter,limit:view.limit<rows.length?view.limit+5:3})}>
        {view.limit<rows.length?'Показать ещё · '+(rows.length-view.limit):'Свернуть'}
      </button>}
    </>}
  </>;
  return staff ? <section className="hd-panel hq" data-team="true">{content}</section> : content;
}
