import { useState } from 'react';
import {useEntryState} from '@/shared/hooks/useEntryState';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {staffDirectory} from '@/entities/api/directories';
import {metrics,dateText,conflict,dateKey} from '@/widgets/task-gantt/stageHours';
import {TaskDesk,useMinute} from './TaskDesk';
import {WorkPanel} from './WorkPanel';
import {ticketRow,duration} from './reportModel';
import {ContractHours} from './ContractHours';
import { ticketsApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useTaskPages } from '@/entities/task/useTaskPages';

import type { ProjectStageResponse, TicketListItem, TaskKanbanItem } from '@/entities/types';
import { collectPages } from '@/shared/lib/pagination';
import './workPanel.css';

type Item = TaskKanbanItem & { estimated_hours?: string|number|null; actual_hours?: string|number|null };
const states = {planned:'Запланирован',active:'В работе',completed:'Завершён',on_hold:'На паузе',skipped:'Пропущен'};
const closed = (t: TicketListItem) => ['closed','resolved'].includes(t.status);

function split<T extends {stage_id?: string|null}>(items:T[], ids:Set<string>) {
  const groups = new Map<string,T[]>();
  for (const item of items) {
    const key = !item.stage_id ? 'none' : ids.has(item.stage_id) ? item.stage_id : 'unknown';
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key,group);
  }
  return groups;
}

export function ProjectReport({projectId,stages}: {projectId:string; stages:ProjectStageResponse[]}) {
  const staff = useAuthStore(s=>canViewTasks(s.user));
  const [selected,select] = useEntryState('project-report-scope-'+projectId,'all');
  const [tab,setTab]=useEntryState('project-report-tab-'+projectId,'stages');
  const [riskOnly,filterRisk]=useState(false);
  const [status,filterStatus]=useState('');
  const directory=useQuery({...staffDirectory,enabled:staff});
  const names=new Map((directory.data?.items??[]).map(u=>[u.id,u.full_name||u.username]));
  const now=useMinute();
  const tickets = useQuery({
    queryKey:['tickets','project',projectId],
    queryFn:async ({signal})=>(await collectPages((page,size)=>
      ticketsApi.getAll(page,size,{project_ids:[projectId]},signal))).items,
  });
  const board = useTaskPages({type:'project',project_id:projectId},{size:100},staff,true);
  if (tickets.isError || (staff && board.isError)) return <button className="work-choice" onClick={()=>{
    if (tickets.isError) void tickets.refetch();
    if (staff && board.isError) void board.refetch();
  }}>Не удалось загрузить сводку. Повторить</button>;
  if (!tickets.data || (staff && (board.isPending || board.hasNextPage)))
    return <p role="status">Загружаем данные всех этапов…</p>;

  const tasks = new Map<string,Item>();
  if (staff) for (const page of board.data?.pages ?? []) {
    for (const column of page.columns) for (const task of column.tasks.items) tasks.set(task.id,task);
  }
  const ids = new Set(stages.map(s=>s.id));
  const taskGroups = split([...tasks.values()],ids);
  const ticketGroups = split(tickets.data,ids);
  const rows = [...stages].sort((a,b)=>a.execution_order-b.execution_order)
    .map(s=>({id:s.id,label:s.execution_order+'. '+s.name,status:states[s.status] as string}));
  for (const key of ['none','unknown']) if (taskGroups.has(key)||ticketGroups.has(key))
    rows.push({id:key,label:key==='none'?'Без этапа':'Этап недоступен',status:''});
  const today=dateKey(new Date(now).toISOString());
  const issues=new Map(stages.map(s=>[s.id,(taskGroups.get(s.id)??[]).filter(t=>conflict(t,s,today)).length]));
  const flagged=new Set(stages.filter(s=>s.is_overdue || issues.get(s.id)).map(s=>s.id));
  const pending=tickets.data.filter(t=>t.status==='pending_approval');
  const current=rows.find(r=>r.id===selected);
  const scope=current?.id??'all';
  const stage=stages.find(s=>s.id===scope);
  const args='?project_id='+projectId+(stage?'&stage_id='+stage.id:'');
  const work=current?taskGroups.get(scope)??[]:[...tasks.values()];
  const feed=current?ticketGroups.get(scope)??[]:tickets.data;
  const tabs=[['stages','Этапы · '+stages.length],['tickets','Заявки · '+feed.length]];
  if(staff)tabs.push(['tasks','Задачи · '+work.length]);
  tabs.push(['contracts','Абонентские часы']);
  return <section className="wp-project" aria-label="Аналитика проекта">
    <div className="wp-head">
      <div><h3>{current?.label||'Весь проект'}</h3>
        <span>{current?current.status:'Завершено этапов · '+stages.filter(s=>s.status==='completed').length+' из '+stages.length}</span>
      </div>
      <Link to="/analytics?section=projects">Все проекты</Link>
      {current&&<button onClick={()=>select('all')}>Весь проект</button>}
      {stage&&<Link to={'/projects/'+projectId+'/stages?stage_id='+stage.id}>Открыть этап →</Link>}
      <Link to={'/tickets/new'+args} state={{ticketOrigin:true}}>+ Заявка</Link>
      {staff&&<Link to={'/tasks/new'+args} state={{origin:stage?'stage':'project'}}>+ Задача</Link>}
    </div>
    <div className="wp-tabs">{tabs.map(([k,label])=><button key={k} aria-pressed={tab===k}
      onClick={()=>{filterStatus('');setTab(k);if(k==='stages'||k==='contracts')select('all')}}>{label}</button>)}</div>
    {tab==='contracts'?<ContractHours projectId={projectId}/>:
      tab==='tasks'&&staff?<TaskDesk tasks={work} tickets={tickets.data} names={names}/>:
      tab==='tickets'?<>
        {status&&<div className="wp-tabs"><button onClick={()=>filterStatus('')}>{status==='waiting'?'Ожидают ответа':'На согласовании'} ×</button></div>}
        <WorkPanel key={scope+status} single client={!staff} rows={feed.filter(t=>!status||t.status===status).map(ticketRow)}/>
      </>:
      <>
      <div className="wp-time">
        <button aria-pressed={!riskOnly} onClick={()=>filterRisk(false)}>Все этапы <b>{stages.length}</b></button>
        <button aria-pressed={riskOnly} onClick={()=>filterRisk(!riskOnly)}>Риск по срокам <b>{flagged.size}</b></button>
        <button onClick={()=>{filterStatus('pending_approval');setTab('tickets')}}>На согласовании <b>{pending.length}</b></button>
        {staff?<button onClick={()=>setTab('tasks')}>Факт с таймерами <b>{duration(metrics(undefined,work,now).fact)}</b></button>:
          <button onClick={()=>{filterStatus('waiting');setTab('tickets')}}>Ожидают ответа <b>{feed.filter(t=>t.status==='waiting').length}</b></button>}
      </div>
      <div className="wp-box">
        <p className="wp-note">Выберите этап, чтобы увидеть {staff?'задачи и ':''}заявки по нему. Полоса показывает долю {staff?'выполненных задач':'решённых и закрытых заявок'}.</p>
        {!rows.length&&<p className="wp-note">В проекте ещё нет этапов и записей.</p>}
        {riskOnly&&!flagged.size&&<p>Нет этапов с нарушением сроков.</p>}
        {rows.filter(r=>!riskOnly||flagged.has(r.id)).map(r=>{
          const s=stages.find(s=>s.id===r.id);
          const list=taskGroups.get(r.id)??[];
          const links=ticketGroups.get(r.id)??[];
          const {fact,estimate}=metrics(s,list,now);
          const risks=issues.get(r.id)??0;
          const count=staff?list.length:links.length;
          const done=staff?list.filter(t=>t.status==='done').length:links.filter(closed).length;
          return <button key={r.id} className="wp-stage" onClick={()=>{select(r.id);setTab(staff&&list.length?'tasks':'tickets')}}>
            <span><b>{r.label}</b><small>{r.status} {s?' · '+dateText(s.planned_end):''}</small>
              {staff&&s?.responsible_id&&<small>{names.get(s.responsible_id)}</small>}</span>
            <span>{done} из {count} · {count?Math.round(done/count*100)+'%':'—'}
              <i><i style={{width:(count?100*done/count:0)+'%'}}/></i></span>
            {staff&&<span>{duration(estimate)} / {duration(fact)}<small>Оценка задач / факт</small></span>}
            <span>Заявок · {links.length}<small>На согласовании · {links.filter(t=>t.status==='pending_approval').length}</small></span>
            <span className="wp-risk">{s?.is_overdue?'Срок прошёл ':''}{staff&&risks?'Вне сроков этапа · '+risks:''}</span>
            <span>→</span>
          </button>;
        })}
      </div></>}
  </section>;
}
