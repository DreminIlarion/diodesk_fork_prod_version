import { useRef, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { formatHours, wasCompletedLate, isCurrentlyOverdue } from '../lib/helpers';
import { inPeriod, overlaps, type Period } from '../model/period';
import { activity, groupHours } from '../model/chartData';
import { STATUS_LABEL } from '../model/config';
import type { TaskAnalyticsProps, AnalyticsTask } from '../model/types';
import './charts.css';

type Detail = {title:string; tasks:AnalyticsTask[]};
const series = [['created','Создано'],['done','Выполнено']] as const;
const dimensions = ['Этапы','Проекты','Сотрудники'] as const;

export function TaskCharts({tasks,range,users,onTaskOpen}:TaskAnalyticsProps & {range:Period}) {
  const [dimension,setDimension] = useState<typeof dimensions[number]>('Этапы');
  const [all,setAll] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail,setDetail] = useState<Detail>();
  const show = (title:string,items:AnalyticsTask[])=>{
    setDetail({title,tasks:items});
    dialog.current?.showModal();
    dialog.current?.scrollTo(0,0);
  };
  const relevant = tasks.filter(t=>overlaps(t,range));
  if (!relevant.length) return <p>За выбранный период задач нет. Попробуйте изменить даты или фильтры.</p>;
  const {bins,max,step} = activity(tasks,range);
  const done = tasks.filter(t=>t.status==='done' && inPeriod(t.completed_at,range));
  const late = done.filter(wasCompletedLate);
  const onTime = done.filter(t=>t.due_date && !wasCompletedLate(t));
  const noDue = done.filter(t=>!t.due_date);
  const pct = (n:number)=>done.length ? n/done.length*100 : 0;
  const deadlines = [
    {label:'В срок',color:'var(--tc-green)',tasks:onTime},
    {label:'С опозданием',color:'var(--tc-red)',tasks:late},
    {label:'Без срока',color:'var(--tc-grey)',tasks:noDue},
  ];
  const rows = groupHours(done,t=>{
    const project = t.project?.name || 'Без проекта';
    if (dimension==='Проекты') return [t.project_id || '',project];
    if (dimension==='Сотрудники') {
      const u = users.get(t.assignee_id || '');
      return [t.assignee_id || '',u?.full_name || u?.username || (t.assignee_id?'Сотрудник '+t.assignee_id.slice(0,6):'Без исполнителя')];
    }
    return [(t.project_id || '')+'/'+(t.stage_id || ''), project+' · '+(t.stage_name || 'Без этапа')];
  });
  const peak = Math.max(1,...rows.flatMap(r=>[r.plan,r.fact]));
  const open = relevant.filter(t=>!['done','cancelled'].includes(t.status));
  const levels = [['critical','Критический'],['high','Высокий'],['medium','Средний'],['low','Низкий']] as const;
  const risks = levels.map(([key,label])=>{
    const items = open.filter(t=>t.priority===key);
    return {label,items,late:items.filter(isCurrentlyOverdue)};
  });
  const largest = Math.max(1,...risks.map(r=>r.items.length));
  return <div className="tc">
    <section className="ta-panel">
      <h3>Создано и выполнено</h3>
      <div className="tc-key">{series.map(([key,label])=><button key={key} disabled={!bins.some(b=>b[key].length)}
        onClick={()=>show(label,bins.flatMap(b=>b[key]))}>
        <i className={'tc-'+key}/>{label} · {bins.reduce((n,b)=>n+b[key].length,0)}
      </button>)}</div>
      {bins.some(b=>b.created.length || b.done.length) ? <>
        <div className="tc-bars">{bins.map((b,i)=><div key={i}>
          {series.map(([key,label])=>{
            const n = b[key].length;
            const title = label+' · '+b.title;
            return <button key={key} title={title+' · '+n} aria-label={title+' · '+n} disabled={!n}
              onClick={()=>show(title,b[key])}>
              {!!n && <small>{n}</small>}<i className={'tc-'+key} style={{height:n/max*78+'%'}}/>
            </button>;
          })}
          <small>{b.label}</small>
        </div>)}</div>
        <p>{step===1?'По дням':'Дней в интервале · '+step+' · Подписи показывают начало интервала'}</p>
      </> : <p>За период задач не создавали и не завершали.</p>}
    </section>
    <section className="ta-panel">
      <h3>Соблюдение сроков</h3>
      {done.length ? <>
        <button className="tc-ring" onClick={()=>show('Выполнено',done)}
          style={{background:'conic-gradient(var(--tc-green) '+pct(onTime.length)+'%,var(--tc-red) 0 '+pct(onTime.length+late.length)+'%,var(--tc-grey) 0)'}}>
          <span><b>{done.length}</b>Выполнено</span>
        </button>
        {deadlines.map(d=><button className="tc-stat" key={d.label} disabled={!d.tasks.length} onClick={()=>show(d.label,d.tasks)}>
          <i style={{background:d.color}}/>{d.label}<b>{d.tasks.length}</b><small>{Math.round(pct(d.tasks.length))}%</small>
        </button>)}
      </> : <p>За период нет выполненных задач.</p>}
    </section>
    <section className="ta-panel">
      <h3>Трудозатраты завершённых задач</h3>
      <div className="tc-key">{dimensions.map(d=><button key={d} aria-pressed={dimension===d}
        onClick={()=>{setDimension(d);setAll(false);}}>{d}</button>)}</div>
      {rows.length ? <>
        <div className="tc-key"><span><i className="tc-created"/>План</span><span><i className="tc-done"/>Факт</span></div>
        {rows.slice(0,all?undefined:5).map((row,i)=><button className="tc-row" key={i} onClick={()=>show(row.name,row.tasks)}>
          <strong>{row.name}</strong><span>{formatHours(row.plan)} / {formatHours(row.fact)}</span>
          <i className="tc-created" style={{width:row.plan/peak*100+'%'}}/>
          <i className="tc-done" style={{width:row.fact/peak*100+'%'}}/>
        </button>)}
        {rows.length>5 && <button onClick={()=>setAll(!all)}>{all?'Свернуть':'Показать все · '+rows.length}</button>}
        <p>Все накопленные часы задач, завершённых за период. Сотрудник определяется по текущему назначению.</p>
      </> : <p>За период нет завершённых задач для сравнения.</p>}
    </section>
    <section className="ta-panel">
      <h3>Открытые по приоритету</h3>
      <p>Из задач выбранного периода, которые открыты сейчас. Красным выделены просроченные.</p>
      {risks.map(r=><button key={r.label} className="tc-row" disabled={!r.items.length} onClick={()=>show(r.label+' приоритет',r.items)}>
        <strong>{r.label}</strong><span>{r.items.length}</span>
        <i className="tc-created" style={{width:r.items.length/largest*100+'%'}}>
          <i style={{width:r.late.length/Math.max(1,r.items.length)*100+'%',background:'var(--tc-red)'}}/>
        </i>
        <small>Просрочено · {r.late.length}</small>
      </button>)}
    </section>
    <dialog ref={dialog} aria-label={detail?.title} onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
      <div>
        <header><h3>{detail?.title} · {detail?.tasks.length}</h3>
          <button aria-label="Закрыть" onClick={()=>dialog.current?.close()}><X size={18}/></button></header>
        {detail?.tasks.map(t=><button key={t.id} className="ta-item" onClick={()=>onTaskOpen?.(t)}>
          <span><small>{t.number} · {STATUS_LABEL[t.status]}</small><strong>{t.title}</strong></span><ChevronRight size={16}/>
        </button>)}
      </div>
    </dialog>
  </div>;
}
