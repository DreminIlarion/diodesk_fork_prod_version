import {Link} from 'react-router-dom';
import {dateText,metrics} from '@/widgets/task-gantt/stageHours';
import {duration} from '@/widgets/project-report/reportModel';
import {useMinute} from '@/widgets/project-report/TaskDesk';
import type {Report} from './useReports';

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
