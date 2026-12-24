import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { ticketsApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useTaskPages } from '@/entities/task/useTaskPages';
import { STATUS_MAP } from '@/entities/ticket/presentation';
import type { ProjectStageResponse, TicketListItem, TaskKanbanItem } from '@/entities/types';
import { collectPages } from '@/shared/lib/pagination';
import './projectReport.css';

type Item = TaskKanbanItem & { estimated_hours?: string|number|null; actual_hours?: string|number|null };
const hours = (n:number) => n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ч';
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
  const [selected,select] = useState('');
  const tickets = useQuery({
    queryKey:['tickets','project',projectId],
    queryFn:async ({signal})=>(await collectPages((page,size)=>
      ticketsApi.getAll(page,size,{project_ids:[projectId]},signal))).items,
  });
  const board = useTaskPages({type:'project',project_id:projectId},{size:20},staff,true);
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
  rows.unshift({id:'all',label:'Весь проект',status:'Завершено этапов · '+stages.filter(s=>s.status==='completed').length+' из '+stages.length});

  return <section className="project-report" aria-label="Сводка по проекту и этапам">
    <h3>Проект и этапы</h3>
    <p>{staff ? 'Выполненные задачи и часы без незакрытых таймеров. ' : ''}В заявках учтены решённые и закрытые. Нажмите строку для подробностей.</p>
    <div className="pr-head" data-staff={staff}>
      <span>Этап</span>{staff && <><span>Задачи</span><span>План / факт</span></>}<span>Заявки</span>
    </div>
    {rows.map(({id,label,status})=>{
      const list = id==='all' ? [...tasks.values()] : taskGroups.get(id) ?? [];
      const feed = id==='all' ? tickets.data : ticketGroups.get(id) ?? [];
      const done = list.filter(t=>t.status==='done').length;
      const plan = list.reduce((sum,t)=>sum+Number(t.estimated_hours||0),0);
      const actual = list.reduce((sum,t)=>sum+Number(t.actual_hours||0),0);
      const open = selected===id;
      return <div key={id} className="pr-line">
        <button type="button" className="pr-group" data-staff={staff} aria-expanded={open} onClick={()=>select(open?'':id)}>
          <span><strong><ChevronRight size={16}/>{label}</strong><small>{status}</small></span>
          {staff && <>
            <span><small>Задачи</small>{done} из {list.length}
              {!!list.length && <i><em style={{width:100*done/list.length+'%'}}/></i>}</span>
            <span><small>План / факт</small>{list.length ? hours(plan)+' / '+hours(actual) : '—'}</span>
          </>}
          <span><small>Заявки</small>{feed.filter(closed).length} из {feed.length}</span>
        </button>
        {open && <div className="pr-data">
          {ids.has(id) && <Link to={`/projects/${projectId}/stages?stage_id=${id}`}>Открыть этап →</Link>}
          {staff && !!list.length && <>
            <b>Задачи · {list.length}</b>
            {list.map(t=><Link key={t.id} to={'/tasks/'+t.id}><span>{t.title}</span><small>{hours(Number(t.actual_hours||0))}</small></Link>)}
          </>}
          {!!feed.length && <b>Заявки · {feed.length}</b>}
          {feed.map(t=><Link key={t.id} to={'/tickets/'+encodeURIComponent(t.number)}><span>{t.title}</span><small>{STATUS_MAP[t.status]?.label ?? t.status}</small></Link>)}
          {!list.length && !feed.length && <span>{staff?'Задач и заявок пока нет':'Нет доступных заявок'}</span>}
        </div>}
      </div>;
    })}
  </section>;
}
