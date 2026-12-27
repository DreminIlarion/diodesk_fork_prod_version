import {useSearchParams} from 'react-router-dom';
import {feedbacksApi,type Feedback} from '@/entities/api/client';
import {collectPages} from '@/shared/lib/pagination';
import {useAuthStore} from '@/entities/session/model/authStore';
import {WorkPanel} from '@/widgets/project-report/WorkPanel';
import {ticketRow} from '@/widgets/project-report/reportModel';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ChevronRight, X } from 'lucide-react';
import { ticketDirectory } from '@/entities/api/directories';
import type { TicketListItem as Row } from '@/entities/types';
import { STATUS_MAP } from '@/entities/ticket/presentation';
import { DateField } from '@/shared/ui/DateField';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { age, groups, iso, pending, percent, period, solved, timeline, withdrawn } from '../model/report';
import './ticketReport.css';

export function TicketReport({client}:{client:boolean}) {
  const {data,isError,refetch} = useQuery(ticketDirectory);
  const [charts,setCharts]=useEntryState('tickets-analysis-charts',false);
  const [range,setRange] = useEntryState('ticket-chart-dates',period(0));
  const [params]=useSearchParams();
  const [project,setProject] = useEntryState('ticket-chart-project',params.get('scope')||'');
  const dialog = useRef<HTMLDialogElement>(null);
  const [selection,setSelection] = useState<{label:string;items:Row[]}>();
  function show(label:string,items:Row[]) {
    setSelection({label,items});
    dialog.current?.showModal();
    dialog.current?.scrollTo(0,0);
  }
  if (isError) return <button onClick={()=>void refetch()}>Не удалось загрузить заявки. Повторить</button>;
  if (!data) return <p role="status">Загружаем обращения…</p>;
  const projects = groups(data.items,t=>t.project?.id || t.project_id || '-');
  const rows = data.items.filter(t=>{
    const created = iso(new Date(t.created_at));
    return (!project || (t.project?.id || t.project_id || '-')===project)
      && (!range.from || created>=range.from) && (!range.to || created<=range.to);
  });
  const active = rows.filter(pending).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
  const completed = rows.filter(solved);
  const other = rows.filter(withdrawn);
  const bins = timeline(rows,range.from,range.to);
  const peak = Math.max(1,...bins.map(b=>b.items.length));
  const ages = [0,1,3,7,14].map((n,i,a)=>({
    label:['До суток','1–2 дня','3–6 дней','7–13 дней','14 дней и больше'][i],
    items:active.filter(t=>age(t.created_at)>=n && age(t.created_at)<(a[i+1]??Infinity)),
  }));
  const outcome = [
    {label:'Решены или закрыты',items:completed,color:'var(--tr-green)'},
    {label:'Ещё открыты',items:active,color:'var(--tr-blue)'},
    {label:'Отменены или отклонены',items:other,color:'var(--tr-grey)'},
  ];
  const byTopic = groups(rows,t=>t.type || 'Без типа');
  const byAgent = client ? [] : groups(active,t=>t.assignee?.id || '-');
  const stale = active.filter(t=>age(t.updated_at)>=3).sort((a,b)=>Date.parse(a.updated_at)-Date.parse(b.updated_at));
  const attention = client ? active : stale;
  const attentionLabel = client ? 'Дольше всего открыты' : 'Без обновлений от трёх суток';
  const today = iso(new Date());
  return <section className="tr-report">
    <div className="tr-controls">
      <strong>По дате создания</strong>
      <div>{[7,30,90,0].map(n=>{
        const dates = period(n);
        return <button key={n} aria-pressed={range.from===dates.from && range.to===dates.to}
          onClick={()=>setRange(dates)}>{n?n+' дней':'Всё время'}</button>;
      })}</div>
      <div><DateField label="С даты" value={range.from} max={range.to||today} onChange={from=>setRange({...range,from})}/>
        — <DateField label="По дату" value={range.to} min={range.from} max={today} onChange={to=>setRange({...range,to})}/></div>
      <FilterDropdown label="Все проекты" placeholder="Все проекты" searchable
        value={project} onChange={setProject}
        options={projects.map(([value,items])=>({value,label:items[0].project?.name || 'Без проекта',sublabel:'Заявок · '+items.length}))}/>
    </div>
    <div className="wp-tabs">
      <button aria-pressed={!charts} onClick={()=>setCharts(false)}>Сводка</button>
      <button aria-pressed={charts} onClick={()=>setCharts(true)}>Динамика и сроки</button>
    </div>
    <Quality rows={rows} client={client} show={show}/>
    {!charts?<WorkPanel client={client} rows={rows.map(ticketRow)}/> : !rows.length ? <p>За эти даты нет обращений. Измените период или проект.</p> :
    <div className="tr-grid">
      <article>
        <h3>Поступление заявок</h3>
        <p>Всего за период · {rows.length}. Цвет показывает результат на сегодня.</p>
        <div className="tr-plot">{bins.map((b,i)=>
          <button key={i} title={b.title+' · '+b.items.length} disabled={!b.items.length}
            onClick={()=>show(b.title,b.items)}>
            {!!b.items.length && <b>{b.items.length}</b>}
            <span style={{height:b.items.length/peak*80+'%'}}>
              {[withdrawn,pending,solved].map((test,k)=><i key={k} style={{flex:b.items.filter(test).length,background:outcome[2-k].color}}/>)}
            </span>
            <small>{b.start}</small>
          </button>)}</div>
        <p>Под столбцами указано начало интервала. Нажмите на столбец для просмотра заявок.</p>
      </article>
      <article>
        <h3>Результат обращений</h3>
        <button className="tr-ring" onClick={()=>show('Все обращения',rows)}
          style={{background:'conic-gradient(var(--tr-green) '+completed.length/rows.length*360+'deg,var(--tr-blue) 0 '+(rows.length-other.length)/rows.length*360+'deg,var(--tr-grey) 0)'}}>
          <span><b>{percent(completed.length,rows.length)}</b>решено</span>
        </button>
        {outcome.map(o=><button className="tr-legend" key={o.label} disabled={!o.items.length} onClick={()=>show(o.label,o.items)}>
          <i style={{background:o.color}}/>{o.label}<b>{o.items.length}</b>
        </button>)}
      </article>
      <article>
        <h3>Сколько времени заявки открыты</h3>
        <p>От создания до сегодня, включая ожидание ответа и паузы.</p>
        {active.length ? ages.map(({label,items},i)=><button className="tr-bar" key={label} disabled={!items.length} onClick={()=>show(label,items)}>
          {label}<b>{items.length}</b>
          <span><i style={{width:percent(items.length,active.length),background:i>=3?'var(--tr-orange)':'var(--tr-blue)'}}/></span>
        </button>) : <p>Все обращения обработаны.</p>}
      </article>
      <article>
        <h3>{client?'С чем вы обращаетесь':'Тематика обращений'}</h3>
        {byTopic.map(([type,items])=><button className="tr-bar" key={type} onClick={()=>show(type,items)}>
          {type}<b>{items.length} · {percent(items.length,rows.length)}</b>
          <span><i style={{width:percent(items.length,rows.length)}}/></span>
        </button>)}
      </article>
      {!client && <article>
        <h3>Очередь по исполнителям</h3>
        <p>Открытые заявки. Оранжевым отмечены обращения возрастом от семи суток.</p>
        {!byAgent.length && <p>Открытых заявок нет.</p>}
        {byAgent.map(([id,items])=>{
          const u = items[0].assignee;
          const name = u?.full_name || u?.username || (u?'Сотрудник':'Без исполнителя');
          const old = items.filter(t=>age(t.created_at)>=7);
          return <button key={id} className="tr-bar" onClick={()=>show(name,items)}>
            {name}<b>{items.length} · от 7 дней — {old.length}</b>
            <span><i style={{width:percent(items.length,byAgent[0][1].length)}}>
              <i style={{width:percent(old.length,items.length),background:'var(--tr-orange)'}}/></i></span>
          </button>;
        })}
      </article>}
      <article className={client?'tr-wide':''}>
        <h3>{attentionLabel}</h3>
        {!attention.length && <p>Таких заявок нет.</p>}
        {attention.slice(0,5).map(t=><Link className="tr-line" key={t.id} to={'/tickets/'+encodeURIComponent(t.number)}>
          <span><small>{t.number} · {STATUS_MAP[t.status]?.label || t.status}</small>{t.title}</span>
          <b>{age(client?t.created_at:t.updated_at)||'<1'} дн.</b><ChevronRight size={16}/>
        </Link>)}
        {attention.length>5 && <button onClick={()=>show(attentionLabel,attention)}>Показать все · {attention.length}</button>}
      </article>
    </div>}
    <dialog aria-label={selection?.label} ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
      <div>
        <header><h3>{selection?.label} · {selection?.items.length}</h3><button aria-label="Закрыть" onClick={()=>dialog.current?.close()}><X size={18}/></button></header>
        {selection?.items.map(t=><Link className="tr-line" key={t.id} to={'/tickets/'+encodeURIComponent(t.number)}>
          <span><small>{t.number} · {STATUS_MAP[t.status]?.label || t.status}</small>{t.title}</span>
          <small>{new Date(t.created_at).toLocaleDateString('ru-RU')}</small><ChevronRight size={16}/>
        </Link>)}
      </div>
    </dialog>
  </section>;
}

function Quality({rows,client,show}:{rows:Row[];client:boolean;show:(label:string,items:Row[])=>void}){
  const account=useAuthStore(s=>s.user?.id||s.user?.user_id);
  const feedback=useQuery({
    queryKey:['feedbacks','quality',account,client],
    queryFn:()=>collectPages<Feedback>((page,size)=>client?feedbacksApi.getMy(page,size):feedbacksApi.getAll(page,size)),
    retry:false,
  });
  const times=rows.flatMap(t=>t.resolved_at?[{row:t,ms:Date.parse(t.resolved_at)-Date.parse(t.created_at)}]:[])
    .filter(x=>x.ms>=0).sort((a,b)=>a.ms-b.ms);
  const mid=Math.floor(times.length/2);
  const median=times.length?(times[mid].ms+times[Math.floor((times.length-1)/2)].ms)/7200000:0;
  const byId=new Map(rows.map(t=>[t.id,t]));
  const ratings=(feedback.data?.items??[]).filter(f=>byId.has(f.ticket_id));
  const low=ratings.filter(f=>f.rating<=3);
  const reviewed=(items:Feedback[])=>[...new Set(items.map(f=>byId.get(f.ticket_id)!))];
  return <div className="wp-time">
    <button disabled={!times.length} onClick={()=>show('По времени решения',times.map(x=>x.row).reverse())}>
      Медиана до решения · {times.length}<b>{times.length?median.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ч':'Нет данных'}</b>
    </button>
    <button disabled={!ratings.length} onClick={()=>show('Оценённые заявки',reviewed(ratings))}>
      {client?'Мои оценки':'Оценки клиентов'} · {ratings.length}
      <b>{feedback.isError?'Недоступно':feedback.isPending?'…':ratings.length?
        (ratings.reduce((s,f)=>s+f.rating,0)/ratings.length).toLocaleString('ru-RU',{maximumFractionDigits:2})+' / 5':'Нет оценок'}</b>
    </button>
    <button disabled={!low.length} onClick={()=>show('Оценки до трёх звёзд',reviewed(low))}>
      Оценки от 1 до 3 звёзд<b>{feedback.data?low.length:'—'}</b>
    </button>
  </div>;
}
