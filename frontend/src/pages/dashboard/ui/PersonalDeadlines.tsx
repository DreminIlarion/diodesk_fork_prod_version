import {ListChecks, CalendarDays, Clock} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useTaskPages} from '@/entities/task/useTaskPages';
import {useEntryState} from '@/shared/hooks/useEntryState';
import type {TaskViewItem} from '@/entities/task/view';
import {ST_LABEL} from '@/entities/task/labels';
import {workTime,useMinuteClock} from '@/entities/ticket/ui/WorkTime';
import {spent,dateKey,dateText} from '@/widgets/task-gantt/stageHours';

export function PersonalDeadlines({uid}:{uid:string}) {
  const board=useTaskPages({type:'my'},{size:20},true,true);
  const [selected,select]=useEntryState('daily-tasks-'+uid,0);
  const [limit,setLimit]=useEntryState('daily-limit-'+uid,3);
  const now=useMinuteClock(true);
  const today=dateKey(new Date(now).toISOString());
  const tasks:TaskViewItem[]=board.data?.pages.flatMap(page=>page.columns.flatMap(col=>col.tasks.items))
    .filter(t=>t.assignee_id===uid&&!['done','cancelled'].includes(t.status))??[];
  const items=tasks.map(t=>{
    const plan=Number(t.estimated_hours)||0;
    const fact=spent(t,now);
    const due=dateKey(t.due_date);
    return {t,plan,fact,due,late:!!due&&due<today,over:plan>0&&fact>plan};
  }).sort((a,b)=>Number(b.late)-Number(a.late)||(a.due||'Z').localeCompare(b.due||'Z'));
  const groups=[items.filter(i=>i.t.status==='in_progress'),items.filter(i=>i.late),
    items.filter(i=>i.over),items.filter(i=>i.due===today),items];
  const index=groups[selected]?.length?selected:4;
  const rows=groups[index];
  const estimated=items.filter(i=>i.plan>0);
  const total=estimated.reduce((sum,i)=>sum+i.plan,0);
  const actual=estimated.reduce((sum,i)=>sum+i.fact,0);
  return <section className="hd-panel day-tasks">
    <header><h2><ListChecks/>Мои задачи</h2><div className="day-links"><Link to="/tasks/new">+ Создать задачу</Link><Link to="/tasks?view=list">К списку ↗</Link></div></header>
    {board.isError?<button onClick={()=>void board.refetch()}>Повторить загрузку</button>:
    board.isPending||board.hasNextPage?<p>Проверяем сроки…</p>:!items.length?<p>Нет открытых задач на вас.</p>:<>
      {!!total&&<div className="day-budget">
        <div className="day-totals">
          <div>Потрачено<strong>{workTime(actual*3600)}</strong></div>
          <div>По плану<strong>{workTime(total*3600)}</strong></div>
        </div>
        <progress value={Math.min(actual,total)} max={total} aria-label="Расход запланированного времени"/>
        <small>Открытые задачи с оценкой · {estimated.length} из {items.length}</small>
      </div>}
      <div className="day-filters">
        {['В работе','Просрочено','Сверх плана','Сегодня','Все'].map((name,i)=>
          <button key={name} disabled={!groups[i].length} aria-pressed={index===i}
            onClick={()=>{select(i);setLimit(3)}}>{name} <b>{groups[i].length}</b></button>)}
      </div>
      {rows.slice(0,limit).map(({t,plan,fact,due,late,over})=>
        <Link key={t.id} className="day-task" to={'/tasks/'+t.id} state={{fromDashboard:true}}>
          <small>{[t.project?.name||t.number,t.stage_name].filter(Boolean).join(' · ')}</small>
          <strong>{t.title}</strong>
          <div className="day-meta"><span>{ST_LABEL[t.status]}</span><small data-risk={late}><CalendarDays size={14}/>{due?(late?'Срок прошёл ':'до ')+dateText(due):'Без срока'}</small></div>
          <small data-risk={over}><Clock size={14}/>Факт {workTime(fact*3600)}{plan?' / план '+workTime(plan*3600):' · Без оценки'}</small>
        </Link>)}
      {rows.length>3&&<button className="hd-more" onClick={()=>setLimit(limit<rows.length?limit+5:3)}>
        {limit<rows.length?'Показать ещё':'Свернуть'}</button>}
    </>}
  </section>;
}
