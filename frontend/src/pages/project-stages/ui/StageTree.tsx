import {useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {useStageBranches} from '@/widgets/task-gantt/useStageBranches';
import {ChevronRight,GripVertical} from 'lucide-react';
import type {ProjectStageResponse as Stage} from '@/entities/types';
import type {TaskViewItem as Task} from '@/entities/task/view';
import {parentIdOf,taskTree} from '@/entities/task/hierarchy';

import type {UsersMap} from '../model/types';
import {STATUS,ST_LABEL} from '../model/config';
import {conflict,dateText,hours,metrics,spent} from '@/widgets/task-gantt/stageHours';
import {makeScale,StageScale} from '@/widgets/task-gantt/StageScale';
import './stageTree.css';

function period(start?:string|null,end?:string|null){
  if(!start && !end)return 'Нет дат';
  if(!start)return 'До '+dateText(end);
  if(!end)return 'С '+dateText(start);
  return dateText(start)===dateText(end)?dateText(start):dateText(start)+' – '+dateText(end);
}

type Props={stages:Stage[];users:UsersMap;tasks:Task[];projectId:string;timeline:boolean};
export function StageTree({stages,users,tasks,projectId,timeline}:Props){
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),60000);return ()=>clearInterval(id)},[]);
  const today=new Date(now).toLocaleDateString('sv-SE');
  const scale=useMemo(()=>makeScale(stages,tasks,today),[stages,tasks,today]);
  const groups=new Map<string,Task[]>(stages.map(s=>[s.id,[]]));

  for(const t of tasks){
    const id=t.stage_id || '';
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id)!.push(t);
  }
  const single=groups.size===1 && stages.length===1;
  const keys=[...groups.keys()].map(id=>'stage-'+id);
  const {fold,save,toggle,lift,dragProps,target,plus,bar,byId}=useStageBranches(tasks,projectId,'tree',keys.length>1?keys.filter((_,i)=>i!==Math.max(0,stages.findIndex(s=>s.status==='active'))):[]);
  const name=(id?:string|null)=>id?users[id]?.full_name || 'Нет данных':'Не назначен';
  function collapse(id:string,title:string){
    return <button className="sp-fold" onClick={()=>toggle(id)} aria-expanded={!fold.has(id)}
      aria-label={(fold.has(id)?'Развернуть ':'Свернуть ')+title}><ChevronRight size={17}/></button>;
  }
  return <div className="sp-tree">
    {!single && <div className="sp-help">{timeline?'Фон — сроки этапа · синяя полоса — план · зелёная — факт · точка — срок задачи · красный — выход за план':
      'Перетащите за ⋮⋮ на нового родителя. Нажмите ↰ у подзадачи, чтобы поднять её на уровень или сделать самостоятельной.'}</div>}
    {bar}
    {(!single || tasks.some(t=>parentIdOf(t))) && <div className="sp-options">
      {!single && <button onClick={()=>save(keys)}>Только этапы</button>}
      <button onClick={()=>save(tasks.map(t=>t.id))}>Основные задачи</button>
      <button onClick={()=>save([])}>Развернуть всё</button>
    </div>}
    <div className="sp-scroll"><div className="sp-grid" data-time={timeline}>
      <div className="sp-row sp-labels">
        <span>{single?'Задача':'Этап / задача'}</span><span>Исполнитель</span><span>Статус</span>
        {timeline?<StageScale scale={scale} header/>:<span>План / факт</span>}
        <span>Часы<br/>план / факт</span><span/>
      </div>
      {[...groups].map(([id,group])=>{
        const s=stages.find(x=>x.id===id);
        const title=s?s.execution_order+'. '+s.name:id?'Этап недоступен':'Без этапа';
        const key='stage-'+id;
        const {budget,estimate,fact,pct,missing}=metrics(s,group,now);
        const rows=single || !fold.has(key) ? taskTree(group,fold).rows : [];
        const lastChild=new Map<string,string>();
        for(const row of rows)lastChild.set(parentIdOf(row.task)??'',row.task.id);
        const continuing:boolean[]=[];
        return <section className="sp-group" key={key}>
          <div className="sp-head" {...target(id)}>
            {!single && <div className="sp-row">
              <div className="sp-title">{collapse(key,title)}
                {s?<Link to={'/projects/'+projectId+'/stages?stage_id='+id}>{title}</Link>:title}</div>
              <span>{s?name(s.responsible_id):'—'}</span>
              <span>{s?STATUS[s.status].label:'—'}</span>
              {timeline?<StageScale scale={scale} stage={s}/>:s?<div>{period(s.planned_start,s.planned_end)}
                <small>{period(s.started_at,s.completed_at)}</small></div>:<span>—</span>}
              <span>{budget??'—'} / {hours(fact)}</span>{s?plus(id):<span/>}
            </div>}
            <div className="sp-summary">
              {s && timeline && <span>{period(s.planned_start,s.planned_end)}</span>}
              {pct!=null?<><progress max={100} value={Math.min(100,pct)}/><b data-risk={pct>100}>{pct}% времени</b></>:<span>Нет плановых часов</span>}
              <span>Завершено {group.filter(t=>t.status==='done').length} из {group.length}</span>
              <span data-risk={budget!=null && estimate>budget}>Оценка задач {hours(estimate)} ч{budget!=null && estimate>budget?' · сверх плана '+hours(estimate-budget)+' ч':''}</span>
              {!!missing && <span>Без оценки: {missing}</span>}
            </div>
          </div>
          {single && !group.length && <p className="p-5">В этом этапе пока нет задач.</p>}
          {(single || !fold.has(key)) && rows.map(({task:t,depth,count})=>{
            const warning=conflict(t,s,today);
            const parent=byId.get(parentIdOf(t)??'');
            const last=lastChild.get(parentIdOf(t)??'')===t.id;
            continuing[depth]=!last;
            return <div className="sp-row sp-task" data-parent={count>0} data-root={!depth} key={t.id} {...target(id,t)}>
              <div className="sp-title sp-node">
                <button className="sp-grip" aria-label={'Перенести '+t.number}
                  {...dragProps(t)}><GripVertical size={16}/></button>{lift(t)}
                {Array.from({length:Math.min(depth,10)},(_,i)=>
                  <i key={i} className="sp-wire" data-end={i===Math.min(depth,10)-1}
                    data-down={i===Math.min(depth,10)-1?!last:continuing[i+1]}/>)}
                {count?collapse(t.id,t.title):<span className="sp-leaf"/>}
                <Link to={'/tasks/'+t.id} state={{fromStage:true}}>
                  <span>{t.title}</span>
                  <small>{depth>10 && `Уровень ${depth+1} · `}{t.number}{parent && parent.stage_id!==t.stage_id?' · из '+parent.number:''}
                    {!!count && <b>Подзадач: {count}</b>}</small>
                </Link>
              </div>
              <span>{name(t.assignee_id)}</span>
              <div><span className="sp-status" data-state={t.status}>{ST_LABEL[t.status]}</span>
                {timeline && t.due_date && <small>До {dateText(t.due_date)}</small>}
                {warning && <small data-risk>{warning}</small>}</div>
              {timeline?<StageScale scale={scale} stage={s} task={t} warning={warning}/>:<div>
                {period(t.planned_start,t.due_date)}
                <small>{period(t.started_at,t.completed_at)}</small></div>}
              <span>{t.estimated_hours==null?'—':hours(Number(t.estimated_hours))} / {hours(spent(t,now))}</span>
              {plus(id,t)}
            </div>;
          })}
        </section>;
      })}
    </div></div>
    <small>План этапа — 8 ч за рабочий день (пн–пт). Процент — фактические часы всех задач / план этапа.</small>
  </div>;
}
