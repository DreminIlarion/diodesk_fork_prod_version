import { ProjectGantt } from '@/widgets/task-gantt/ProjectGantt';
import { StageTree } from './StageTree';
import type { ProjectStageResponse } from '@/entities/types';
import type { UsersMap } from '../model/types';
import { taskTree } from '@/entities/task/hierarchy';
import type { TaskViewItem } from '@/entities/task/view';

import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ChartGantt, ArrowUpRight, ListChecks, Loader2, Plus, Ticket } from 'lucide-react';
import { tasksApi, ticketsApi } from '@/entities/api/client';
import type { TaskStatus } from '@/entities/types';
import { ActionLink } from '@/shared/ui/ActionButton';
import { collectPages } from '@/shared/lib/pagination';
import { ST_LABEL } from '../model/config';
import { useAuthStore } from '@/entities/session/model/authStore';


type Entry = { stage_id?:string|null; id: string; number: string; title: string; status: string };
const ticketLabels: Record<string, string> = {
  new: 'Новая', pending_approval: 'На согласовании', open: 'Открыта', in_progress: 'В работе',
  paused: 'На паузе', waiting: 'Ожидает ответа', resolved: 'Решена', closed: 'Закрыта', reopened: 'Переоткрыта',
  rejected: 'Отклонена', canceled: 'Отменена', cancelled: 'Отменена',
};

function useRecords<T extends Entry>(projectId: string, stageId: string, tasks: boolean, enabled: boolean, load: (page:number,size:number,signal:AbortSignal)=>Promise<{items:T[];has_next:boolean}>) {
  const query = useQuery({
    queryKey: [tasks ? 'tasks' : 'tickets', 'stage', projectId, stageId],
    enabled,
    queryFn: ({ signal }) => collectPages<T>((page,size) => load(page,size,signal)),
  });
  return {
    items: query.data?.items ?? [],
    state: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    reload: () => void query.refetch(),
  };
}

export type RecordTab = 'list'|'gantt'|'tickets';
export function StageRecords({ stages, users, projectId, stageId, data, tab, onTab, stageNames }: {
  stages:ProjectStageResponse[]; users:UsersMap; projectId: string; stageId: string;
  stageNames?:Map<string,string>;
  data?: {tasks: TaskViewItem[];tickets: Entry[]};
  tab?: RecordTab; onTab?: (tab:RecordTab)=>void;
}) {
  const stageLabel = (record:Entry) => stageNames && (record.stage_id
    ? stageNames.get(record.stage_id) ?? 'Этап недоступен' : 'Без этапа');
  const [localView, setLocalView] = useState<RecordTab>('list');
  const view = tab ?? localView;
  const setView = onTab ?? setLocalView;
  const { user } = useAuthStore();
  const allowed = canViewTasks(user);
  const tasks = allowed && view !== 'tickets';
  const stage_ids = [stageId];
  const taskQuery = useRecords<TaskViewItem>(projectId, stageId, true, allowed && !data, async (page,size,signal) => {
    const {columns} = await tasksApi.getKanban({type:'project',project_id:projectId},{page,size,stage_ids},signal);
    return {items:columns.flatMap(c=>c.tasks.items),has_next:columns.some(c=>c.tasks.has_next)};
  });
  const ticketQuery = useRecords<Entry>(projectId, stageId, false, !data,
    (page,size,signal)=>ticketsApi.getAll(page,size,{stage_ids},signal));
  const taskData = data ? {...taskQuery, items:data.tasks, state:'ready'} : taskQuery;
  const ticketData = data ? {...ticketQuery, items:data.tickets, state:'ready'} : ticketQuery;
  const linked = new Map<string,TaskViewItem[]>();
  if (allowed) for (const task of taskData.items) {
    if (!task.ticket_id) continue;
    const group = linked.get(task.ticket_id) ?? [];
    group.push(task);
    linked.set(task.ticket_id,group);
  }
  const { items, state, reload } = tasks ? taskData : ticketData;
  return <section className="st-panel st-links">
    <div className="st-between">
      <div className="st-views st-record-tabs">
        {allowed && <button aria-pressed={view==='list'} onClick={() => setView('list')}><ListChecks size={18} />Дерево задач
          {taskData.state === 'ready' && <b>{taskData.items.length}</b>}</button>}
        {allowed && <button aria-pressed={view==='gantt'} onClick={()=>setView('gantt')}><ChartGantt size={18}/>Диаграмма Ганта</button>}
        <button aria-pressed={!tasks} onClick={() => setView('tickets')}><Ticket size={18} />Заявки
          {ticketData.state === 'ready' && <b>{ticketData.items.length}</b>}</button>
      </div>
      {(!tasks || !!stageId) && (
        <ActionLink to={'/' + (tasks ? 'tasks' : 'tickets') + '/new?project_id=' + projectId + (stageId ? '&stage_id=' + stageId : '')}
          state={tasks ? { origin: 'stage' } : { ticketOrigin: true }}>
          <Plus size={17} />{tasks ? 'Создать задачу' : 'Создать заявку'}
        </ActionLink>
      )}
    </div>
    <div className="st-body">
      {state === 'loading' ? <Loader2 className="animate-spin" aria-label="Загрузка" /> :
        state === 'error' ? <p role="alert">Не удалось загрузить список. <button className="underline" onClick={reload}>Повторить</button></p> :
          tasks && view==='gantt' ? <ProjectGantt stages={stages} users={users} tasks={taskData.items} projectId={projectId}/> :
          tasks ? <StageTree stages={stages} users={users} tasks={taskData.items} projectId={projectId} timeline={false}/> :
          !items.length ? <p>Заявок пока нет</p> : <>
            {ticketData.items.map(item=>{

                const children=linked.get(item.id);
                return <div key={item.id}><RecordLink item={item} stage={stageLabel(item)}/>
                  {children && <details className="stage-linked"><summary>Задачи по заявке · {children.length}</summary>
                    {taskTree(children,new Set()).rows.map(({task,depth})=>
                      <div key={task.id} style={{paddingInlineStart:Math.min(depth,4)*14}}><RecordLink item={task} task stage={stageLabel(task)}/></div>)}
                  </details>}
                </div>;
              })}
          </>}
    </div>

  </section>;
}

function RecordLink({item,task=false,stage}:{item:Entry;task?:boolean;stage?:string}) {
  return <Link className="st-record" state={{fromStage:true}}
    to={task ? '/tasks/'+item.id : '/tickets/'+item.number}>
    <div><strong>{item.title}</strong><small>#{item.number}{stage && ' · '+stage}</small></div>
    <span data-state={item.status}>{(task ? ST_LABEL[item.status as TaskStatus] : ticketLabels[item.status]) ?? item.status}</span>
    <ArrowUpRight size={17}/>
  </Link>;
}
