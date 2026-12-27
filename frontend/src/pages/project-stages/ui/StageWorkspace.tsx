import type { ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ticketsApi } from '@/entities/api/client';
import { useTaskPages } from '@/entities/task/useTaskPages';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
import { collectPages } from '@/shared/lib/pagination';
import { sortStages } from '../lib/helpers';
import { StageRecords, type RecordTab } from './StageRecords';
import { TableView } from './TableView';

type Props = Omit<ComponentProps<typeof TableView>, 'counts'|'openRecords'> & {
  projectId:string; view:'plan'|'records'; recordId:string|null; recordTab:string|null;
  openRecords:(id:string, tab:RecordTab)=>void;
};

function byStage<T extends {stage_id?:string|null}>(items:T[]) {
  const groups = new Map<string,T[]>();
  for (const item of items) {
    if (!item.stage_id) continue;
    const rows = groups.get(item.stage_id) ?? [];
    rows.push(item);
    groups.set(item.stage_id, rows);
  }
  return groups;
}

export function StageWorkspace({projectId, view, recordId, recordTab, openRecords, ...table}:Props) {
  const stages = sortStages([...table.stages]);
  const tickets = useQuery({
    queryKey:['tickets','project',projectId],
    enabled:!!stages.length,
    queryFn:async ({signal})=>(await collectPages((page,size)=>
      ticketsApi.getAll(page,size,{project_ids:[projectId]},signal))).items,
  });
  const board = useTaskPages({type:'project',project_id:projectId},{size:20},!!stages.length,true);
  const items = board.data?.pages.flatMap(p=>p.columns.flatMap(c=>c.tasks.items)) ?? [];
  const allTasks = [...new Map(items.map(t=>[t.id,t])).values()];
  const tasks = byStage(allTasks);
  const names = new Map(stages.map(s=>[s.id,s.name]));
  const requests = byStage(tickets.data ?? []);
  const ready = !!board.data && !board.hasNextPage && !board.isError;
  const counts = (id:string)=>({
    tasks:ready ? tasks.get(id)?.length ?? 0 : undefined,
    tickets:tickets.isSuccess ? requests.get(id)?.length ?? 0 : undefined,
  });
  const stage = stages.find(s=>s.id===recordId);
  const unassigned=recordId==='unassigned';
  const tab = recordTab==='tickets' || recordTab==='gantt' ? recordTab : 'list';
  const error = board.isError || tickets.isError;
  return <>
    {error && <button className="st-secondary" onClick={()=>{
      if(board.isError) void board.refetch();
      if(tickets.isError) void tickets.refetch();
    }}>Не удалось загрузить данные этапов. Повторить</button>}
    {view==='plan' || !stages.length ? <TableView {...table} counts={counts} openRecords={openRecords}/> : <>
      <div className="st-panel st-between p-4">
        <FilterDropdown label="Этап" required searchable value={stage?.id ?? (unassigned?'unassigned':'all')} placeholder="Выберите этап"
          onChange={id=>{if(id) openRecords(id,tab)}}
          options={[{value:'all',label:'Все этапы',sublabel:'Задачи · '+(ready?allTasks.length:'…')+'   Заявки · '+(tickets.data?.length ?? '…')},
            {value:'unassigned',label:'Без этапа'},...stages.map(s=>({
            value:s.id, label:s.execution_order+'. '+s.name,
            sublabel:'Задачи · '+(counts(s.id).tasks ?? '…')+'   Заявки · '+(counts(s.id).tickets ?? '…'),
          }))]}/>
        {unassigned?<span>Записи без этапа</span>:stage ? <button className="st-secondary" onClick={()=>table.onOpen(stage)}>Открыть этап →</button>
          : <span className="text-sm text-[var(--text-secondary)]">Весь проект, включая записи без этапа</span>}
      </div>
      {ready && tickets.isSuccess ?
        <StageRecords stages={unassigned?[]:stage ? [stage] : stages} users={table.users} key={recordId ?? 'all'} projectId={projectId} stageId={stage?.id ?? ''}
          stageNames={stage ? undefined : names} tab={tab}
          onTab={next=>openRecords(recordId ?? "all",next)}
          data={unassigned?{tasks:allTasks.filter(t=>!t.stage_id),tickets:tickets.data.filter(t=>!t.stage_id)}:stage ? {tasks:tasks.get(stage.id) ?? [],tickets:requests.get(stage.id) ?? []} : {tasks:allTasks,tickets:tickets.data}}/>
        : !error && <p role="status">Загружаем задачи и заявки…</p>}
    </>}
  </>;
}
