import {WorkReport} from './WorkReport';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {ChartNoAxesCombined,FolderOpen,Ticket,Users,FileClock} from 'lucide-react';
import {useAuthStore} from '@/entities/session/model/authStore';
import {canViewTasks} from '@/entities/session/model/taskAccess';
import {staffDirectory} from '@/entities/api/directories';
import {useEntryState} from '@/shared/hooks/useEntryState';
import {FilterDropdown} from '@/shared/ui/FilterDropdown';
import {TeamReport} from '@/widgets/task-analytics/ui/TeamReport';
import {recent} from '@/widgets/task-analytics/model/period';
import {isCurrentlyOverdue} from '@/widgets/task-analytics/lib/helpers';
import {ticketRow} from '@/widgets/project-report/reportModel';
import {ProjectPortfolio} from '../projects/ui/ProjectPortfolio';
import {FlowChart} from '../projects/ui/FlowChart';
import {TicketReport} from '../tickets/ui/TicketReport';
import {type Access,type Report,useReports} from './useReports';
import {Hours} from './Operations';
import '@/widgets/task-analytics/analytics.css';
import './analytics.css';

const sections=[
  ['overview','Общая сводка',ChartNoAxesCombined],
  ['projects','Проекты и этапы',FolderOpen],
  ['tickets','Заявки и качество поддержки',Ticket],
  ['team','Загрузка сотрудников',Users],
  ['work','Время по карточкам',FileClock],
  ['contracts','Договоры и расход часов',FileClock],
] as const;

export default function AnalyticsPage(){
  const user=useAuthStore(s=>s.user);
  const accountId=user?.id||user?.user_id;
  const staff=canViewTasks(user);
  const [params]=useSearchParams();
  const scope=params.get('scope');
  if(!accountId)return null;
  const available=sections.filter(([id])=>staff||(id!=='team'&&id!=='work'));
  const section=available.find(([id])=>id===params.get('section'))?.[0]??'overview';
  return <div className="desk-section insight" key={accountId}>
    <h1>Аналитика</h1>
    <nav aria-label="Разделы аналитики">{available.map(([id,label,Icon])=>
      <Link key={id} aria-current={section===id?'page':undefined} to={'/analytics?section='+id+(scope&&id!=='projects'?'&scope='+scope:'')}>
        <Icon size={17}/>{label}
      </Link>)}</nav>
    {section==='work'?<WorkReport accountId={accountId}/>:
      section==='projects'?<ProjectPortfolio accountId={accountId}/>:
      section==='tickets'?<TicketReport client={!staff}/>:
      <Reports accountId={accountId} staff={staff} section={section}/>}
  </div>;
}

function Reports(props:Access & {section:string}){
  const report=useReports(props,props.section);
  const {projects,project,select,loading,error}=report;
  return <>
    <div className="ins-scope"><FilterDropdown searchable label="Все проекты" placeholder="Все проекты"
      options={projects.map(p=>({value:p.id,label:p.name,sublabel:p.key}))}
      value={project?.id??''} onChange={v=>select(String(v||''))}/>
      {project&&<Link to={'/projects/'+project.id+'?tab=analytics'} state={{fromPortfolio:true}}>Открыть проект →</Link>}
    </div>
    {error?<button onClick={()=>void error.refetch()}>Не удалось собрать сводку. Повторить</button>:
      loading?<p role="status">Загружаем данные…</p>:
      props.section==='team'?<People report={report}/>:
      props.section==='contracts'?<Hours report={report} staff={props.staff}/>:
      <Overview report={report} staff={props.staff}/>}
  </>;
}

function Overview({report,staff}:{report:Report;staff:boolean}){
  const {feed,tasks,scope}=report;
  const open=feed.filter(t=>ticketRow(t).active);
  const stale=open.filter(t=>ticketRow(t).late);
  const late=tasks.filter(isCurrentlyOverdue);
  const stages=scope.flatMap(p=>p.stages??[]);
  const cards=[
    ['Проекты',scope.length,'projects'],['Открытые заявки',open.length,'tickets'],
    ['На согласовании',open.filter(t=>t.status==='pending_approval').length,'tickets'],
    ['Просроченные этапы',stages.filter(s=>s.is_overdue).length,null],
    staff?['Просроченные задачи',late.length,null]:['Ожидают ответа',open.filter(t=>t.status==='waiting').length,'tickets']
  ];
  const attention=open.sort((a,b)=>a.updated_at.localeCompare(b.updated_at));
  return <>
    <div className="ins-metrics">{cards.map(([label,count,to])=>to ?
      <Link key={label} to={'/analytics?section='+to+(report.project&&to!=='projects'?'&scope='+report.project.id:'')}>{label}<b>{count}</b></Link> :
      <div key={label}>{label}<b>{count}</b></div>)}</div>
    <div className="ins-pair"><FlowChart tickets={feed}/>
      <section className="wp-box"><h2>Дольше всего без обновлений</h2>
        <p>Открыты без изменений от трёх суток · {stale.length}</p>
        {attention.slice(0,5).map(t=><Link className="ins-line" key={t.id} to={'/tickets/'+encodeURIComponent(t.number)}>
          <span>{t.title}</span><small>{Math.floor((Date.now()-Date.parse(t.updated_at))/86400000)} дн.</small>
        </Link>)}
        {!open.length&&<p>Открытых заявок нет.</p>}
      </section>
    </div>
    <section className="wp-box"><h2>Состояние проектов</h2>
      {scope.map(p=>{
        const items=open.filter(t=>(t.project?.id||t.project_id)===p.id);
        const stages=p.stages??[];
        return <Link key={p.id} className="ins-line" state={{fromPortfolio:true}} to={'/projects/'+p.id+'?tab=analytics'}>
          <b>{p.name}</b><span>Открытых заявок · {items.length}</span>
          <span>Этапов завершено · {stages.filter(s=>s.status==='completed').length} / {stages.length} →</span>
        </Link>;
      })}
      {!scope.length&&<p>Нет доступных проектов.</p>}
    </section>
  </>;
}

function People({report}:{report:Report}){
  const directory=useQuery(staffDirectory);
  const navigate=useNavigate();
  const [days,choose]=useEntryState('analytics-days',0);
  if(directory.isError)return <button onClick={()=>void directory.refetch()}>Повторить загрузку сотрудников</button>;
  if(!directory.data)return <p>Загружаем сотрудников…</p>;
  return <div className="ta-report">
    <div className="wp-tabs">{[7,30,90,0].map(n=><button key={n} aria-pressed={days===n}
      onClick={()=>choose(n)}>{n?n+' дней':'Всё время'}</button>)}</div>
    <TeamReport users={new Map(directory.data.items.map(u=>[u.id,u]))} tasks={report.tasks}
      range={days?recent(days):{from:'',to:''}} onTaskOpen={t=>navigate('/tasks/'+t.id)}/>
  </div>;
}
