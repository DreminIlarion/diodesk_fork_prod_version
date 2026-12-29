import { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { GanttExport } from './GanttExport';
import { useStageBranches } from './useStageBranches';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { Link } from 'react-router-dom';
import { ChevronRight, GripVertical } from 'lucide-react';
import type { ProjectStageResponse as Stage } from '@/entities/types';
import type { TaskViewItem as Task } from '@/entities/task/view';
import { taskTree } from '@/entities/task/hierarchy';
import { conflict, dateKey, dateText, metrics, hours } from './stageHours';
import { ST_LABEL } from '@/entities/task/labels';
const statusLabels={active:'В работе',planned:'Запланирован',on_hold:'На паузе',completed:'Завершён',skipped:'Пропущен'};
type UsersMap=Record<string,{full_name?:string|null}>;
import { makeScale } from './StageScale';
import './projectGantt.css';

type Props={sections?:{label:string;items:Task[]}[];projectId:string; stages:Stage[]; tasks:Task[]; users:UsersMap; onView?:(task:Task)=>void};
const short=(s:string)=>dateText(s).slice(0,5);
const period=(a:string,b:string)=>a&&b?short(a)+' – '+short(b):a?'С '+short(a):b?'До '+short(b):'Без дат';

export function ProjectGantt({sections,projectId,stages,tasks,users,onView}:Props){
  const projectName=useQueryClient().getQueryData<{name:string}>(['projects','detail',projectId])?.name;
  const [selected,select]=useEntryState<string|null>('gantt-selected-'+projectId,null);
  const [onlyRisk,filter]=useEntryState('gantt-risks-'+projectId,false);
  const {fold,save,toggle,lift,dragProps,target,plus,bar:transfer}=useStageBranches(tasks,projectId,onView?'board-gantt':'gantt');
  const today=new Date().toLocaleDateString('sv-SE');
  const groups=new Map<string,Task[]>(stages.map(s=>[s.id,[]]));
  for(const t of tasks){
    const id=t.stage_id && groups.has(t.stage_id)?t.stage_id:'';
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id)!.push(t);
  }
  const overview=useMemo(()=>makeScale(stages,tasks,today),[stages,tasks,today]);
  const active=sections?null:selected!==null && groups.has(selected)?selected:groups.size===1?[...groups.keys()][0]:null;
  const stage=stages.find(s=>s.id===active);
  const list=active===null?[]:groups.get(active)!;
  const risks=list.filter(t=>conflict(t,stage,today));
  const detail=active===null?overview:makeScale(stage?[stage]:[],list,today);
  const rows=taskTree(onlyRisk?risks:list,onlyRisk?new Set():fold).rows;
  function axis(scale:typeof overview,item?:Stage|Task,window?:Stage){
    const {at,ticks}=scale;
    const task=item && 'number' in item?item:undefined;
    const start=dateKey(item?.planned_start),end=dateKey(task?task.due_date:(item as Stage|undefined)?.planned_end);
    const from=dateKey(item?.started_at);
    const to=dateKey(item?.completed_at)||(from && !['done','completed','cancelled','skipped'].includes(item?.status??'')?today:'');
    const left=task?dateKey(window?.planned_start):start,right=task?dateKey(window?.planned_end):end;
    const bar=(a:string,b:string)=>({left:at(a)+'%',width:Math.max(0,at(b)-at(a))+'%'});
    return <div className="pg-axis">
      {ticks.map(t=><i key={t} style={{left:at(t)+'%'}}>{!item&&<span>{short(t)}</span>}</i>)}
      {left&&right&&<div className="pg-window" style={bar(left,right)}/>}
      {item&&start&&end&&<div className="pg-plan" style={bar(start,end)} title={'План '+dateText(start)+' – '+dateText(end)}/>}
      {item&&!!start!==!!end&&<div className="pg-marker" style={{left:at(start||end)+'%'}} title={period(start,end)}/>}
      {from&&<div className="pg-fact" style={bar(from,to||from)} title={'Факт '+dateText(from)+' – '+dateText(to)}/>}
      {item&&[[task?start:'',end,0],[from,to,1]].map(([a,b,i])=>{
        if(typeof a!=='string'||typeof b!=='string'||!a||!b)return null;
        return <div key={i} className={i?'pg-bottom':'pg-top'}>
          {left&&a<left&&<b style={bar(a,b<left?b:left)}/>}
          {right&&b>right&&<b style={bar(a>right?a:right,b)}/>}
        </div>
      })}
      {at(today)>=0&&at(today)<=100&&<em title={'Сегодня '+short(today)} style={{left:at(today)+'%'}}/>}
    </div>;
  }
  function header(scale:typeof overview,label:string){
    return <div className="pg-row pg-header"><strong>{label}</strong>{axis(scale)}</div>;
  }
  if(sections)return <div className="pg">
    <div className="pg-legend"><strong>Сроки задач</strong><span>План</span><span>Факт</span><small>Сегодня · {dateText(today)}</small></div>
    <div className="pg-scroll"><div className="pg-grid">
      {header(overview,'Задачи по проектам')}
      {sections.map(({label,items})=><details open key={items[0].project_id||'none'}>
        <summary className="cursor-pointer p-3 font-semibold bg-[var(--hover-2)]">{label} · {items.length}</summary>
        {[...items].sort((a,b)=>(a.due_date||'Z').localeCompare(b.due_date||'Z')).map(t=>
          <button type="button" className="pg-row pg-stage" key={t.id} onClick={()=>onView?.(t)}>
            <div><strong>{t.title}</strong><small>{t.number} · {ST_LABEL[t.status]} · {t.assignee_id && users[t.assignee_id]?.full_name || 'Без исполнителя'}</small></div>
            {t.planned_start||t.started_at||t.due_date?axis(overview,t):<small>Нет дат</small>}
          </button>)}
      </details>)}
    </div></div>
  </div>;
  return <div className="pg">
    <div className="pg-top"><div className="pg-legend"><strong>Сроки проекта</strong><span>План</span><span>Факт</span><span>За рамками этапа</span><small>Сегодня · {dateText(today)}</small></div>
    <div className="pg-export"><GanttExport stages={stages} tasks={tasks} users={users} project={projectName}/></div></div>
    <div className="pg-scroll pg-overview"><div className="pg-grid">
      {header(overview,'Выберите этап для разбора')}
      {[...groups].map(([id,items])=>{
        const s=stages.find(x=>x.id===id);
        const count=items.filter(t=>conflict(t,s,today)).length;
        const {budget,estimate}=metrics(s,items,Date.now());
        return <button key={id} className="pg-row pg-stage" aria-pressed={active===id}
          onClick={()=>{select(id);filter(false);save([]);requestAnimationFrame(()=>document.getElementById('pg-focus')?.scrollIntoView({block:'start'}))}}>
          <div><strong>{s?s.execution_order+'. '+s.name:'Без этапа'}</strong>
            <small>{s?period(dateKey(s.planned_start),dateKey(s.planned_end))+' · '+statusLabels[s.status]+' · ':''}Задач: {items.length}</small>
            {!!count&&<b>За рамками: {count}</b>} {budget!=null&&estimate>budget&&<b>Сверх плана {hours(estimate-budget)} ч</b>}
          </div>
          {s?axis(overview,s):<span>Нет границ этапа</span>}
        </button>
      })}
    </div></div>
    {active!==null&&<>
      {transfer}
      <div className="pg-tools" id="pg-focus"><button onClick={()=>document.querySelector('.pg-overview')?.scrollIntoView({block:'center'})}>↑ К этапам</button><strong>{stage?.name??'Без этапа'}</strong>
        <button aria-pressed={onlyRisk} onClick={()=>filter(!onlyRisk)}>Только отклонения · {risks.length}</button>
        {plus(active)}
      </div>
      <div className="pg-scroll"><div className="pg-grid">
        {header(detail,stage?'Заливка — сроки этапа':'Задачи без этапа')}
        {stage&&<div className="pg-row pg-reference" {...target(active)}><strong>Этап · {period(dateKey(stage.planned_start),dateKey(stage.planned_end))}</strong>{axis(detail,stage,stage)}</div>}
        {rows.map(({task:t,depth,count})=>{
          const warning=conflict(t,stage,today);
          return <div className="pg-row" key={t.id} {...target(active,t)}>
            <div className="pg-task" style={{paddingLeft:Math.min(depth,5)*14}}>
              <button className="sp-grip" {...dragProps(t)}><GripVertical size={16}/></button>{lift(t)}
              {!!count&&!onlyRisk&&<button aria-label="Подзадачи" aria-expanded={!fold.has(t.id)} onClick={()=>{
                toggle(t.id);
              }}><ChevronRight size={16}/></button>}
              <Link onClick={e=>{if(onView&&!e.ctrlKey&&!e.metaKey){e.preventDefault();onView(t)}}} to={'/tasks/'+t.id} state={{fromStage:true}}><small>{t.number}</small>{t.title}
                <small>{users[t.assignee_id??'']?.full_name??'Не назначен'} · {ST_LABEL[t.status]}</small>
                <small>{period(dateKey(t.planned_start),dateKey(t.due_date))} {warning&&<b>{warning}</b>}</small>
              </Link>{plus(active,t)}
            </div>{axis(detail,t,stage)}
          </div>
        })}
      </div></div>
      {!rows.length&&<p>{onlyRisk?'Выходов за сроки нет':'В этапе пока нет задач'}</p>}
    </>}
  </div>;
}
