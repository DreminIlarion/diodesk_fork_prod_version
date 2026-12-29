import {memo} from 'react';
import {useQuery} from '@tanstack/react-query';
import {projectsApi} from '@/entities/api/client';
import type {TaskViewItem} from '../model/types';
import type {SimpleUser,CounterpartyCustomer} from '@/entities/types';
import {ProjectGantt} from '@/widgets/task-gantt/ProjectGantt';
import {FilterDropdown} from '@/shared/ui/FilterDropdown';
import {useEntryState} from '@/shared/hooks/useEntryState';

type Props={tasks:TaskViewItem[];umap:Map<string,SimpleUser|CounterpartyCustomer>;
  onView:(task:TaskViewItem)=>void;pending:boolean};

export const BoardGantt=memo(function BoardGantt({tasks,umap,onView,pending}:Props){
  const [picked,pick]=useEntryState('gantt-project','');
  const projects=new Map<string,{label:string;items:TaskViewItem[]}>();
  for(const t of tasks){
    const id=t.project_id||'none';
    if(!projects.has(id))projects.set(id,{label:t.project?.name||t.project?.key||(t.project_id?t.number.split('-')[0]:'Без проекта'),items:[]});
    projects.get(id)!.items.push(t);
  }
  const all=projects.size>1 && (!picked || !projects.has(picked));
  const key=all?'all':projects.has(picked)?picked:[...projects.keys()][0];
  const id=all||key==='none'?'':key;
  const project=useQuery({queryKey:['projects','detail',id],enabled:!!id,queryFn:()=>projectsApi.getById(id)});
  if(pending)return <p className="p-5">Загружаем задачи для диаграммы…</p>;
  const group=all?{label:'Все проекты',items:tasks}:projects.get(key);
  if(!group)return null;
  const users=Object.fromEntries([...umap].map(([k,u])=>[k,{full_name:u.full_name||u.username}]));
  return <div className="min-w-0 rounded-xl bg-[var(--bg-card)] p-4">
    <div className="flex flex-wrap gap-3 items-center mb-4">
      <strong>Проект</strong>
      {projects.size>1?<FilterDropdown required searchable label="Проект" value={key} placeholder="Выберите проект"
        options={[{value:'all',label:'Все проекты',sublabel:'Задач: '+tasks.length},...[...projects].map(([value,g])=>({value,label:g.label,sublabel:'Задач: '+g.items.length}))]}
        onChange={value=>pick(value||'')}/>:<span>{project.data?.name||group.label}</span>}
      <span className="text-sm text-[var(--text-secondary)]">По фильтрам · {group.items.length}</span>
    </div>
    {id&&project.isPending?<p>Загружаем этапы…</p>:project.isError?
      <button onClick={()=>void project.refetch()}>Не удалось загрузить этапы. Повторить</button>:
      <ProjectGantt sections={all?Array.from(projects.values()):undefined} key={key} projectId={id} stages={project.data?.stages??[]} tasks={group.items} users={users} onView={onView}/>}
  </div>;
});
