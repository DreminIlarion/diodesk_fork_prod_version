import {useState} from 'react';
import {Link} from 'react-router-dom';
import {dateText,metrics} from '@/widgets/task-gantt/stageHours';
import {duration,ticketRow} from '@/widgets/project-report/reportModel';
import {useMinute} from '@/widgets/project-report/TaskDesk';
import {isCurrentlyOverdue} from '@/widgets/task-analytics/lib/helpers';
import type {Access,Report} from './useReports';

export function Hours({report,staff}:{report:Report;staff:boolean}){
  const {scope,contracts,tasks}=report;
  const now=useMinute();
  return <>
    <section className="wp-box"><h2>Лимиты по договорам</h2>
      <p>Лимиты из ставок указаны отдельно от времени задач. Без привязки списаний к договору остаток определить нельзя.</p>
      {contracts.map(c=>{
        const values=[...new Set((c.rates??[]).flatMap(r=>r.hours_subscription==null?[]:[Number(r.hours_subscription)]))];
        const projects=scope.filter(p=>c.project_ids?.includes(p.id));
        return <div key={c.id} className="ins-line">
          <div><b>{c.name}</b><p>{c.status} · {dateText(c.date_start)} — {c.date_end?dateText(c.date_end):'бессрочно'}</p>
            {projects.map(p=><Link className="ins-link" key={p.id} to={'/projects/'+p.id+'?tab=analytics'} state={{fromPortfolio:true}}>{p.name} →</Link>)}</div>
          <strong>{values.length?values.map(duration).join(' / '):'Без лимита абонентских часов'} · {c.period||'Период не указан'}</strong>
        </div>;
      })}
      {!contracts.length&&<p>Нет доступных договоров.</p>}
    </section>
    {staff&&<section className="wp-box"><h2>Часы проектных задач за всё время</h2>
      <p>Факт включает работающие таймеры. Оценки отменённых задач исключены.</p>
      {scope.map(p=>{
        const list=tasks.filter(t=>t.project_id===p.id);
        const {fact,estimate,missing}=metrics(undefined,list,now);
        return <details key={p.id}><summary>{p.name} · Факт {duration(fact)} / оценка {duration(estimate)} · Без оценки {missing}</summary>
          {list.map(t=><Link key={t.id} className="ins-line" to={'/tasks/'+t.id}><span>{t.number} · {t.title}</span>
            <b>{duration(metrics(undefined,[t],now).fact)}</b></Link>)}
          {!list.length&&<p>Задач нет.</p>}
        </details>;
      })}
    </section>}
  </>;
}

export function Deadlines({report,staff,accountId}:{report:Report}&Access){
  const key='analytics-target-hours:'+accountId;
  const [hours,setHours]=useState(()=>localStorage.getItem(key)??'');
  const now=useMinute();
  const limit=Number(hours);
  const valid=Number.isFinite(limit)&&limit>0;
  const stages=report.scope.flatMap(p=>(p.stages??[]).filter(s=>s.is_overdue).map(s=>({p,s})));
  const late=report.tasks.filter(isCurrentlyOverdue);
  const candidates=report.feed.filter(t=>t.resolved_at||ticketRow(t).active).map(t=>({
    t,time:((t.resolved_at?Date.parse(t.resolved_at):now)-Date.parse(t.created_at))/3600000
  })).filter(r=>r.time>=0).sort((a,b)=>b.time-a.time);
  const over=candidates.filter(r=>r.time>limit);
  return <>
    <section className="wp-box"><h2>Срок решения заявок · проверка SLA</h2>
      <p>Личный ориентир в календарных часах от создания до решения или текущего момента. Паузы и рабочий график не вычитаются. Договорный норматив не задан.</p>
      <div className="ins-scope"><label>Ориентир, ч <input type="number" min="0.01" step="any" placeholder="Например, 24" value={hours}
        onChange={e=>{setHours(e.target.value);localStorage.setItem(key,e.target.value)}}/></label>
        {valid&&<b>Сверх ориентира · {over.length} из {candidates.length}</b>}</div>
      {valid&&over.map(({t,time})=><Link className="ins-line" key={t.id} to={'/tickets/'+encodeURIComponent(t.number)}>
        <span>{t.number} · {t.title}</span><small>{t.resolved_at?'Решено':'Открыто'} · {duration(time)} · +{duration(time-limit)}</small>
      </Link>)}
    </section>
    <section className="wp-box"><h2>Просроченные этапы · {stages.length}</h2>
      {stages.map(({p,s})=><Link className="ins-line" key={s.id} to={'/projects/'+p.id+'/stages?stage_id='+s.id}>
        <span>{p.name} · {s.name}</span><small>{dateText(s.planned_end)}</small></Link>)}
    </section>
    {staff&&<section className="wp-box"><h2>Просроченные задачи · {late.length}</h2>
      {late.sort((a,b)=>String(a.due_date).localeCompare(String(b.due_date))).map(t=>
        <Link key={t.id} className="ins-line" to={'/tasks/'+t.id}><span>{t.number} · {t.title}</span><small>{dateText(t.due_date)}</small></Link>)}
    </section>}
  </>;
}
