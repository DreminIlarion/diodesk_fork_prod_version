import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {ChevronDown, FolderOpen} from 'lucide-react';
import {projectDetail} from '@/entities/api/directories';
import type {TicketListItem} from '@/entities/types';
import {dateText} from '@/widgets/task-gantt/stageHours';

function StagePreview({id}:{id:string}){
  const project=useQuery(projectDetail(id));
  if(project.isPending)return <p>Загружаем этапы…</p>;
  if(project.isError)return <button onClick={()=>void project.refetch()}>Повторить загрузку этапов</button>;
  const stages=project.data.stages??[];
  const completed=stages.filter(s=>s.status==='completed').length;
  return <div className="day-preview">
    {!!stages.length&&<>
      <small>Завершено этапов · {completed} из {stages.length}</small>
      <progress value={completed} max={stages.length} aria-label="Завершённые этапы"/>
      {stages.filter(s=>s.status==='active'||s.is_overdue).slice(0,3).map(s=>
        <Link key={s.id} to={'/projects/'+id+'/stages?stage_id='+s.id}>
          {s.name}<small data-risk={s.is_overdue}>{s.is_overdue?'Просрочен':'В работе'} · {dateText(s.planned_end)}</small>
        </Link>)}
    </>}
    <div><Link state={{fromDashboard:true}} to={'/projects/'+id}>Проект ↗</Link>
      <Link to={'/projects/'+id+'/stages'}>Все этапы ↗</Link></div>
  </div>;
}

export function ProjectPulse({tickets,uid,staff}:{tickets:TicketListItem[];uid:string;staff:boolean}){
  const [picked,pick]=useState('');
  const [all,expand]=useState(false);
  const projects=new Map<string,{name:string;company?:TicketListItem['counterparty'];count:number;mine:number}>();
  for(const t of tickets){
    if(!t.project)continue;
    const {id,name}=t.project;
    const entry=projects.get(id)??{name,company:t.counterparty,count:0,mine:0};
    entry.count++;
    if(t.assignee?.id===uid)entry.mine++;
    projects.set(id,entry);
  }
  if(!projects.size)return null;
  const rows=[...projects].sort((a,b)=>b[1].mine-a[1].mine||b[1].count-a[1].count);
  return <section className="hd-panel day-projects">
    <header><h2><FolderOpen/>Проекты с заявками</h2><Link to="/projects">Все проекты ↗</Link></header>
    {rows.slice(0,all?rows.length:3).map(([id,item])=><div key={id}>
      <button onClick={()=>pick(picked===id?'':id)} aria-expanded={picked===id}>
        <span>{item.name}<small>{staff&&item.company?item.company.name+' · ':''}Открыто <b>{item.count}</b>{staff&&<> · На мне <b>{item.mine}</b></>}</small></span>
        <ChevronDown size={16}/>
      </button>
      {picked===id&&<>
        {staff&&item.company&&<Link to={'/counterparties/'+item.company.id}>К контрагенту ↗</Link>}
        <StagePreview id={id}/>
      </>}
    </div>)}
    {rows.length>3&&<button className="hd-more" onClick={()=>expand(!all)}>{all?'Свернуть':'Все с заявками · '+rows.length}</button>}
  </section>;
}
