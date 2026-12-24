import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, ChevronDown } from 'lucide-react';
import type { TicketListItem } from '@/entities/types';
import { ticketDirectory } from '@/entities/api/directories';
import { STATUS_MAP } from '../presentation';
import './ticketInsights.css';

type Props = {
  title?: string;
  tickets?: TicketListItem[];
  companyId?: string;
  projects?: boolean;
  supportUser?: string;
};

export function TicketInsights({title='Аналитика заявок',tickets,companyId,projects,supportUser}: Props) {
  const [open,setOpen] = useState(false);
  const [period,setPeriod] = useState(0);
  const [selected,setSelected] = useState('');
  const [limit,setLimit] = useState(5);
  const query = useQuery({...ticketDirectory, enabled: open && tickets === undefined});
  const all = tickets ?? query.data?.items;
  function choose(key: string) {
    setSelected(key);
    setLimit(5);
  }
  const cutoff = Date.now() - period*86400000;
  const rows = open ? (all ?? []).filter(t =>
    (!companyId || (t.counterparty?.id ?? t.counterparty_id) === companyId) &&
    (!projects || t.project || t.project_id) &&
    (!supportUser || ((t.reporter?.id ?? t.reporter_id)===supportUser && t.title.startsWith('[Поддержка DIO Desk]'))) &&
    (!period || Date.parse(t.created_at) >= cutoff)
  ) : [];
  const groups = new Map<string,TicketListItem[]>();
  let inProgress = 0;
  for (const t of rows) {
    const key = projects ? t.project ? t.project.key+' · '+t.project.name : 'Проект без названия' : t.status;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(t);
    if (t.status==='in_progress' || t.status==='open') inProgress++;
  }
  const chosen = groups.get(selected);
  const visible = chosen ?? rows;
  const label = (key:string)=>projects ? key : STATUS_MAP[key]?.label ?? key;
  const waiting = rows.filter(t=>t.status==='waiting').length;
  return <section className="ti">
    <button className="ti-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      <BarChart3 size={18}/>{title}<ChevronDown size={16}/>
    </button>
    {open && <div className="ti-body">
      <div className="ti-period"><span>По дате создания · доступные вам заявки</span>
        {[30,90,0].map(n=><button key={n} aria-pressed={period===n} onClick={()=>{setPeriod(n);choose('');}}>
          {n ? n+' дней' : 'Всё время'}</button>)}
      </div>
      {!all ? query.isError ? <button onClick={()=>void query.refetch()}>Не удалось загрузить. Повторить</button> : <p role="status">Загружаем заявки…</p> :
        !rows.length ? <p>За этот период заявок нет.</p> : <>
          <div className="ti-kpis">
            <span>Всего <b>{rows.length}</b></span>
            <span>Ожидают ответа <b>{waiting}</b></span>
            <span>Закрыто <b>{rows.filter(t=>t.status==='closed').length}</b></span>
            <span>Открыты и в работе <b>{inProgress}</b></span>
          </div>
          <div className="ti-compare">
            <div className="ti-bars">{[...groups.entries()].sort((a,b)=>b[1].length-a[1].length).map(([key,items])=>
              <button key={key} aria-pressed={selected===key} onClick={()=>choose(key===selected?'':key)}>
                <span>{label(key)}</span><i><em style={{width:100*items.length/rows.length+'%'}}/></i><b>{items.length}</b>
              </button>)}</div>
            <div className="ti-items">
              <strong>{chosen ? label(selected) : 'Все заявки'} · {visible.length}</strong>
              {chosen && <button onClick={()=>choose('')}>Сбросить</button>}
              {visible.slice(0,limit).map(t=><Link key={t.id} to={'/tickets/'+encodeURIComponent(t.number)}>
                <small>#{t.number} · {STATUS_MAP[t.status]?.label ?? t.status}</small>{t.title}
              </Link>)}
              {visible.length>limit && <button onClick={()=>setLimit(limit+10)}>Показать ещё</button>}
            </div>
          </div>
        </>}
    </div>}
  </section>;
}
