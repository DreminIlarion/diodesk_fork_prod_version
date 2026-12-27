import { ChevronRight } from 'lucide-react';
import { taskTree } from '@/entities/task/hierarchy';
import type { TaskViewItem } from '@/entities/task/view';
import { ST_LABEL } from '@/entities/task/labels';
import { useState } from 'react';
import './gantt.css';

function day(value?: string | null) {
  if (!value) return null;
  const d = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return Number.isNaN(+d) ? null : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
const label = (n: number) => new Date(n * 86400000).toLocaleDateString('ru-RU', {
  timeZone: 'UTC', day: 'numeric', month: 'short', year: '2-digit',
});

export function TaskGantt({rows, onView, singleStage = false}: {
  singleStage?: boolean; rows: { task: TaskViewItem; depth: number }[]; onView: (t: TaskViewItem) => void;
}) {
  const today = day(new Date().toISOString())!;
  const lines = rows.map(({task,depth}) => {
    const start = day(task.started_at);
    const end = day(task.completed_at) ?? (start != null && !['done','cancelled'].includes(task.status) ? today : null);
    return {task,depth,created:day(task.planned_start),start,end,due:day(task.due_date)};
  });
  const [focus,setFocus] = useState<number|null>(null);
  const [grouped,setGrouped] = useState(false);
  const [closed,setClosed] = useState(new Set<string>());
  const groups = new Map<string, TaskViewItem[]>();
  for (const {task} of lines) {
    const key = JSON.stringify([task.project_id,task.stage_id ?? task.stage_name]);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(task);
  }
  const byId = new Map(lines.map(line=>[line.task.id,line]));
  const stages: [string,TaskViewItem[]][] = !grouped ? [['all',rows.map(row=>row.task)]] : [...groups].sort(([,a],[,b]) =>
    Number(!a[0].stage_id)-Number(!b[0].stage_id));
  const allClosed = stages.every(([key])=>closed.has(key));
  const dates = lines.flatMap(l=>[l.created,l.start,l.end,l.due]).filter((n): n is number=>n!=null);
  const first = focus ?? Math.min(today,...dates)-1;
  const last = focus == null ? Math.max(today,...dates)+1 : first+13;
  const days = last-first+1;
  const step = Math.ceil(days/7);
  const pos = (d:number) => (d-first)/days*100+'%';
  const ticks = Array.from({length:Math.ceil(days/step)},(_,i)=>first+i*step);
  const short = (n:number) => label(n).split(' ').slice(0,2).join(' ');
  const visible = (n:number) => n>=first && n<=last;
  const overdue = lines.filter(l=>l.due!=null && l.due<today && !['done','cancelled'].includes(l.task.status)).length;
  return <section className="gantt" aria-label="Диаграмма Ганта">
    <div className="gt-tools">
      <strong>{label(first)} — {label(last)}</strong>
      <span>Задач · {lines.length} · просрочено {overdue}</span>
      <div>
        {!singleStage && <button aria-pressed={grouped} onClick={()=>setGrouped(!grouped)}>По этапам</button>}
        <button aria-pressed={focus==null} onClick={()=>setFocus(null)}>Весь период</button>
        <button aria-pressed={focus!=null} onClick={()=>setFocus(today-5)}>2 недели</button>
        <button aria-label="Предыдущие две недели" onClick={()=>setFocus((focus??today-5)-14)}>‹</button>
        <button onClick={()=>setFocus(today-5)}>Сегодня</button>
        <button aria-label="Следующие две недели" onClick={()=>setFocus((focus??today-5)+14)}>›</button>
      </div>
    </div>
    <div className="gt-key">
      <span><i/>План</span><span><i/>В работе с учётом пауз</span>
      <span>◆ Срок</span><span>✓ Выполнено</span><span>● Просрочено</span>
    </div>
    {grouped && <div className="gt-summary">
      <button type="button" onClick={()=>setClosed(allClosed ? new Set() : new Set(groups.keys()))}>
        {allClosed?'Развернуть этапы':'Свернуть этапы'}
      </button>
      <span>Прогресс по задачам в текущей выборке, включая подзадачи</span>
    </div>}
    <div className="gt-row gt-head">
      <strong>Задача и срок</strong>
      <div>{ticks.map(n=><span key={n} style={{left:pos(n)}}>{short(n)}</span>)}
        {visible(today)&&<b style={{left:pos(today+.5)}}>Сегодня</b>}
      </div>
    </div>
    {stages.map(([key,tasks])=>{
      const firstTask = tasks[0];
      const project = firstTask.project?.name || firstTask.project_name;
      const title = firstTask.stage_name || (firstTask.stage_id ? 'Этап без названия' : 'Без этапа');
      const doneCount = tasks.filter(task=>task.status==='done').length;
      const percent = Math.round(doneCount/tasks.length*100);
      const open = !grouped || !closed.has(key);
      return <div key={key}>
        {grouped && <button type="button" className="gt-stage" aria-expanded={open} onClick={()=>setClosed(old=>{
          const next = new Set(old);
          if (open) next.add(key); else next.delete(key);
          return next;
        })}>
          <ChevronRight size={17} className={open?'rotate-90':''}/>
          <strong>{title}{project && <small>{project}</small>}</strong>
          <span>Выполнено {doneCount} из {tasks.length}</span>
          <progress value={doneCount} max={tasks.length} aria-label={title}/>
          <b>{percent}%</b>
        </button>}
        {open && (grouped ? taskTree(tasks,new Set()).rows : rows).map(({task,depth})=>{
      const {start,end,created,due} = byId.get(task.id)!;
      const done = task.status==='done';
      const cancelled = task.status==='cancelled';
      const reference = done ? end : today;
      const late = due!=null && !cancelled && reference!=null && reference>due;
      const from = created ?? start ?? due;
      const until = Math.max(end??-Infinity,due??-Infinity,start??-Infinity,created??-Infinity);
      function range(a:number,b:number,kind:string) {
        if(b<first || a>last || b<a) return null;
        const left=Math.max(first,a);
        return <i className={kind} style={{left:pos(left),width:(Math.min(last,b)+1-left)/days*100+'%'}}/>;
      }
      const hint = [task.title,created!=null&&'Плановое начало '+label(created),start!=null&&'Начата '+label(start),
        due!=null&&'Срок '+label(due),done&&end!=null&&'Выполнена '+label(end)].filter(Boolean).join(' · ');
      return <button key={task.id} className="gt-row" title={hint} onClick={()=>onView(task)} type="button">
        <span className="gt-name" style={{paddingLeft:12+Math.min(depth,4)*12}}>
          <strong>{depth>0 && '↳ '}{task.title}</strong>
          <small>{ST_LABEL[task.status]} · <span className={late?'gt-red':''}>{due==null?'Без срока':(late&&!done?'Просрочено · ':'до ')+short(due)}</span></small>
        </span>
        <span className="gt-line">
          {ticks.map(n=><u key={n} style={{left:pos(n)}}/>)}
          {visible(today)&&<u className="gt-now" style={{left:pos(today+.5)}}/>}
          {created!=null && range(created,due??created,'gt-base')}
          {start!=null && end!=null && range(start,end,done?'gt-done':late?'gt-alert':'gt-work')}
          {due!=null && visible(due) && <b className={late?'gt-red':''} style={{left:pos(due+.5)}}>◆</b>}
          {done && end!=null && visible(end) && <b className="gt-check" style={{left:pos(end+.5)}}>✓</b>}
          {due==null && created==null && start==null ? <small>Без дат</small> :
            until<first ? <small>← Ранее</small> : from!=null && from>last ? <small>Позже →</small> :
            cancelled && due==null ? <small>Отменена</small> : null}
        </span>
      </button>;
        })}
      </div>;
    })}
  </section>;
}
