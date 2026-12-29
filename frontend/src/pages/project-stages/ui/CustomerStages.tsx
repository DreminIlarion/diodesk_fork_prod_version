import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { ticketsApi } from '@/entities/api/client';
import type { ProjectStageResponse as Stage } from '@/entities/types';
import { collectPages } from '@/shared/lib/pagination';
import { dateText } from '@/widgets/task-gantt/stageHours';
import { GanttExport } from '@/widgets/task-gantt/GanttExport';
import type { UsersMap } from '../model/types';
import { sortStages } from '../lib/helpers';
import { StatusBadge } from './StatusBadge';
import './customerStages.css';

function dates(a:string|null,b:string|null) {
  return a && b ? dateText(a)+' — '+dateText(b) : a ? 'С '+dateText(a) : b ? 'До '+dateText(b) : 'Не заданы';
}

export function CustomerStages({projectId,project,stages,users,onOpen}:{
  projectId:string;project:string;stages:Stage[];users:UsersMap;onOpen:(s:Stage)=>void;
}){
  const tickets=useQuery({
    queryKey:['tickets','project',projectId],
    enabled:!!stages.length,
    queryFn:async ({signal})=>(await collectPages((page,size)=>
      ticketsApi.getAll(page,size,{project_ids:[projectId]},signal))).items,
  });
  const ordered=sortStages([...stages]);
  const counts=new Map<string,number>();
  for(const t of tickets.data??[])if(t.stage_id) counts.set(t.stage_id,(counts.get(t.stage_id)??0)+1);
  if(!ordered.length)return <section className="st-panel st-body">Этапы пока не запланированы.</section>;
  const planned=ordered.filter(s=>s.status!=='skipped');
  const done=planned.filter(s=>s.status==='completed').length;
  return <section className="cs-stages">
    <div className="cs-summary st-panel">
      <div><strong>Завершено этапов · {done} из {planned.length}</strong>
        <div className="cs-progress" aria-hidden>{ordered.map(s=><i key={s.id} data-state={s.status}/>)}</div>
      </div>
      <GanttExport project={project} stages={ordered} users={users}/>
    </div>
    {tickets.isError && <button className="st-secondary" onClick={()=>void tickets.refetch()}>Не удалось загрузить заявки. Повторить</button>}
    {ordered.map(s=><button type="button" className="cs-stage st-panel" data-state={s.status} key={s.id} onClick={()=>onOpen(s)}>
      <span className="cs-name"><strong>{s.execution_order}. {s.name}</strong>
        {s.description && <span className="cs-desc">{s.description}</span>}
        {s.responsible_id && users[s.responsible_id]?.full_name && <small>Ответственный · {users[s.responsible_id].full_name}</small>}
      </span>
      <span className="cs-dates"><small>План</small><span>{dates(s.planned_start,s.planned_end)}</span>
        <small>Факт</small><span>{s.started_at||s.completed_at?dates(s.started_at,s.completed_at):'—'}</span>
      </span>
      <span className="cs-state"><StatusBadge status={s.status}/>
        {tickets.isSuccess && <small>Заявки · {counts.get(s.id)??0}</small>}
      </span>
      <ArrowUpRight size={18}/>
    </button>)}
  </section>;
}
