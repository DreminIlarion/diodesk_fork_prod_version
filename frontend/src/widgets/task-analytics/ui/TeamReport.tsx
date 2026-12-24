import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { AnalyticsTask, TaskAnalyticsProps } from '../model/types';
import { inPeriod, type Period } from '../model/period';
import { STATUS_LABEL } from '../model/config';
import { formatHours, isCurrentlyOverdue, toNumber, wasCompletedLate } from '../lib/helpers';

const columns = {
  open:'Открыто', active:'В работе', late:'Просрочено', plan:'Осталось по плану',
  done:'Выполнено', missed:'Из них позже срока', hours:'Факт',
};
type Metric = keyof typeof columns;
const keys = Object.keys(columns) as Metric[];
const hours = (t:AnalyticsTask)=>toNumber(t.actual_hours);
const remaining = (t:AnalyticsTask)=>Math.max(0,toNumber(t.estimated_hours)-hours(t));
const sum = (tasks:AnalyticsTask[],fn:typeof hours)=>tasks.reduce((n,t)=>n+fn(t),0);

export function TeamReport({tasks,users,onTaskOpen,range}:Pick<TaskAnalyticsProps,'tasks'|'users'|'onTaskOpen'> & {range:Period}) {
  const [detail,setDetail] = useState<{id:string;metric:Metric}|null>(null);
  const [sort,setSort] = useState<Metric>('open');
  const limited = !!(range.from || range.to);
  const grouped = new Map<string, AnalyticsTask[]>();
  for (const task of tasks) {
    const id = task.assignee_id || '';
    if (!grouped.has(id)) grouped.set(id,[]);
    grouped.get(id)!.push(task);
  }
  const rows = [...grouped].map(([id,list])=>{
    const user = users.get(id);
    const name = !id ? 'Без исполнителя' : user?.full_name?.trim() || user?.username || 'Сотрудник · '+id.slice(0,6);
    const open = list.filter(t=>!['done','cancelled'].includes(t.status));
    const done = list.filter(t=>t.status==='done' && (!limited || inPeriod(t.completed_at,range)));
    const sets = {
      open, active:open.filter(t=>t.status==='in_progress'), late:open.filter(isCurrentlyOverdue),
      plan:open.filter(t=>toNumber(t.estimated_hours)>0), done, missed:done.filter(wasCompletedLate),
      hours:limited ? done : list,
    };
    const values = {open:open.length,active:sets.active.length,late:sets.late.length,plan:sum(sets.plan,remaining),
      done:done.length,missed:sets.missed.length,hours:sum(sets.hours,hours)};
    return {id,name,sets,values};
  }).filter(r=>r.values.open || r.values.done || r.values.hours)
    .sort((a,b)=>Number(!a.id)-Number(!b.id) || b.values[sort]-a.values[sort] || a.name.localeCompare(b.name,'ru'));
  const current = rows.find(row=>row.id===detail?.id);
  const max = Math.max(1,...rows.filter(row=>row.id).map(row=>row.values.open));
  return <section className="ta-panel team">
    <h3>Загрузка сейчас и результаты за период</h3>
    <p>Первые четыре показателя отражают текущую загрузку. Остаток рассчитан только по задачам с оценкой. Нажмите на число, чтобы увидеть задачи.</p>
    <p>{limited ? 'Факт за период — все сохранённые часы задач, завершённых за выбранные даты.' : 'Факт за всё время включает сохранённые часы открытых и закрытых задач.'} Группировка по текущему исполнителю.</p>
    {!rows.length ? <p>Нет открытых задач или результатов за выбранный период.</p> : <>
      <div className="team-grid team-head">
        <strong>Исполнитель</strong>
        {keys.map(k=><button key={k} aria-pressed={sort===k} onClick={()=>setSort(k)}>{columns[k]}{sort===k?' ↓':''}</button>)}
      </div>
      {rows.map(row=><div key={row.id}>
        <div className="team-grid team-row">
          <strong>{row.name}
            {row.id && <i><i style={{width:row.values.open/max*100+'%'}}/></i>}
          </strong>
          {keys.map(k=><button key={k} disabled={!row.sets[k].length}
            aria-expanded={detail?.id===row.id && detail.metric===k}
            className={(k==='late'||k==='missed') && row.values[k]?'ta-late':''}
            onClick={()=>setDetail(detail?.id===row.id && detail.metric===k ? null : {id:row.id,metric:k})}>
            <small>{columns[k]}</small>
            {k==='plan' && !row.sets.plan.length ? '—' : k==='plan'||k==='hours' ? formatHours(row.values[k]) : row.values[k]}
          </button>)}
        </div>
        {detail && current===row && <div className="team-details">
          <b>{columns[detail.metric]} · {row.sets[detail.metric].length}</b>
          {row.sets[detail.metric].map(t=><button key={t.id} onClick={()=>onTaskOpen?.(t)}>
            <span>{t.number} · {t.title}<small>{STATUS_LABEL[t.status]}{t.due_date && ' · Срок '+t.due_date.slice(0,10).split('-').reverse().join('.')}</small></span>
            <b>{formatHours(detail.metric==='plan'?remaining(t):hours(t))}</b><ChevronRight size={16}/>
          </button>)}
        </div>}
      </div>)}
    </>}
  </section>;
}
