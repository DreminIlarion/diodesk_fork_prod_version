import {useQuery} from '@tanstack/react-query';
import {Link} from 'react-router-dom';
import {ArrowUpRight,Folders} from 'lucide-react';
import {useAuthStore} from '@/entities/session/model/authStore';
import {canViewTasks} from '@/entities/session/model/taskAccess';
import {projectDirectory,myProjectDirectory,ticketDirectory} from '@/entities/api/directories';
import {contractsApi} from '@/entities/api/client';
import {collectPages} from '@/shared/lib/pagination';
import {useEntryState} from '@/shared/hooks/useEntryState';
import type {TicketListItem as Ticket} from '@/entities/types';
import {ticketRow} from '@/widgets/project-report/reportModel';
import {WorkPanel} from '@/widgets/project-report/WorkPanel';
import {useProjectProgress} from '../model/useProjectProgress';
import {FlowChart} from './FlowChart';
import './portfolio.css';

export function ProjectPortfolio({accountId}:{accountId:string}){
  const staff=useAuthStore(s=>canViewTasks(s.user));
  const [scope,setScope]=useEntryState('portfolio-scope','all');
  const [filter,setFilter]=useEntryState('portfolio-filter','all');
  const [term,search]=useEntryState('portfolio-search','');
  const [table,change]=useEntryState('portfolio-table','projects');
  const all=useQuery({...projectDirectory,enabled:staff});
  const company=useQuery({...myProjectDirectory(accountId),enabled:!staff});
  const member=useQuery({...myProjectDirectory(accountId,'member'),enabled:scope==='member'});
  const feed=useQuery(ticketDirectory);
  const contracts=useQuery({queryKey:['contracts','portfolio',accountId],retry:false,
    queryFn:()=>collectPages((page,size)=>contractsApi.list({page,size}))});
  const directory=scope==='member'?member:staff?all:company;
  const byProject=new Map<string,Ticket[]>();
  for(const t of feed.data?.items??[]){
    const id=t.project?.id||t.project_id;
    if(!id)continue;
    const list=byProject.get(id)??[];
    list.push(t);
    byProject.set(id,list);
  }
  const limits=new Map<string,string[]>();
  for(const c of contracts.data?.items??[]){
    const values=[...new Set((c.rates??[]).flatMap(r=>r.hours_subscription==null?[]:[r.hours_subscription]))];
    if(!values.length)continue;
    for(const id of c.project_ids??[]){
      const list=limits.get(id)??[];
      list.push(values.join('/')+' ч · '+(c.period||'без периода')+' · '+c.status);
      limits.set(id,list);
    }
  }
  const rows=(directory.data?.items??[]).map(project=>{
    const tickets=byProject.get(project.id)??[];
    const open=tickets.filter(t=>ticketRow(t).active);
    const stages=project.stages??[];
    return {project,tickets,open,stages,late:stages.filter(s=>s.is_overdue).length,
      waiting:tickets.filter(t=>t.status==='pending_approval').length,
      assigned:open.some(t=>t.assignee?.id===accountId),stale:open.filter(t=>ticketRow(t).late).length};
  }).filter(r=>(scope!=='assigned'||r.assigned)&&
    (r.project.key+' '+r.project.name).toLowerCase().includes(term.trim().toLowerCase()))
    .sort((a,b)=>b.late-a.late||b.stale-a.stale||b.open.length-a.open.length);
  const visible=rows.filter(r=>filter==='late'?r.late:filter==='waiting'?r.waiting:filter==='stale'?r.stale:filter==='open'?r.open.length:true);
  const {root,counts}=useProjectProgress(visible.map(r=>r.project),staff&&table==='projects');
  const records=visible.flatMap(r=>r.tickets);
  const cards=[
    ['all','Проекты',rows.length],
    ['open','Открытые заявки',rows.reduce((s,r)=>s+r.open.length,0)],
    ['waiting','На согласовании',rows.reduce((s,r)=>s+r.waiting,0)],
    ['stale','Без обновлений ≥ 3 дней',rows.reduce((s,r)=>s+r.stale,0)],
    ['late','Просроченные этапы',rows.reduce((s,r)=>s+r.late,0)]
  ] as const;
  const busy=directory.isPending||feed.isPending;
  return <div className="desk-section portfolio">
    <div className="wp-head"><h2>Проекты и этапы</h2><Link to="/projects"><Folders size={17}/> Каталог проектов</Link></div>
    <div className="wp-tabs">
      <button aria-pressed={scope==='all'} onClick={()=>{setScope('all');setFilter('all')}}>Все доступные</button>
      <button aria-pressed={scope==='member'} onClick={()=>{setScope('member');setFilter('all')}}>Я участвую</button>
      {staff&&<button aria-pressed={scope==='assigned'} onClick={()=>{setScope('assigned');setFilter('all')}}>С моими открытыми заявками</button>}
      <input type="search" aria-label="Поиск проектов" placeholder="Название или код проекта" value={term} onChange={e=>search(e.target.value)}/>
    </div>
    {directory.isError||feed.isError?<button onClick={()=>{void directory.refetch();void feed.refetch()}}>Не удалось загрузить данные · Повторить</button>:busy?<p role="status">Собираем сводку…</p>:<>
      <div className="wp"><div className="wp-cards">{cards.map(([id,label,n])=>
        <button key={id} aria-pressed={id===filter} onClick={()=>setFilter(filter===id?'all':id)}>
          <span>{label}</span><strong>{n}</strong></button>)}</div></div>
      <div className="wp-tabs">
        <button aria-pressed={table==='projects'} onClick={()=>change('projects')}>Проекты · {visible.length}</button>
        <button aria-pressed={table==='tickets'} onClick={()=>change('tickets')}>Заявки проектов · {records.length}</button>
        {filter!=='all'&&<button onClick={()=>setFilter('all')}>Проекты · {cards.find(c=>c[0]===filter)?.[1]} ×</button>}
      </div>
      {!visible.length?<p>Нет проектов по выбранным условиям.</p>:table==='tickets'?
        <WorkPanel rows={records.map(ticketRow)} client={!staff}/>:<>
        <div className="wp-box" ref={root}>
          <div className="pf-row pf-label" data-staff={staff}><span>Проект</span><span>Открыто / всего</span><span>Согласовано / ждут</span>
            <span>Этапы завершены</span>{staff&&<span>Задачи выполнены</span>}<span>Абонентские часы</span><span/></div>
          {visible.map(({project:p,tickets,open,stages,late,waiting,stale})=>{
            const progress=counts[p.id];
            return <Link key={p.id} data-project-id={p.id} data-staff={staff} className="pf-row" to={'/projects/'+p.id+'?tab=analytics'} state={{fromPortfolio:true}}>
              <span><b>{p.name}</b><small>{p.key}</small></span>
              <span><small>Открыто / всего</small>{open.length} / {tickets.length}{!!stale&&<em>Без обновлений · {stale}</em>}</span>
              <span><small>Согласовано / ждут</small>{tickets.filter(t=>t.approved_at).length} / {waiting}</span>
              <span><small>Этапы завершены</small>{stages.filter(s=>s.status==='completed').length} / {stages.length}{!!late&&<em>Просрочено · {late}</em>}</span>
              {staff&&<span><small>Задачи выполнены</small>{progress?<>
                {progress.done} / {progress.total}<i><i style={{width:(progress.total?100*progress.done/progress.total:0)+'%'}}/></i>
              </>:progress===null?'Недоступно':'…'}</span>}
              <span><small>Абонентские часы</small>{contracts.isError?'Недоступно':contracts.isPending?'…':limits.get(p.id)?.join(' · ')||'—'}</span>
              <ArrowUpRight size={17}/>
            </Link>;
          })}
        </div>
        <FlowChart tickets={records}/>
      </>}
      <p className="wp-note">В сводке только заявки выбранных проектов. Нажмите на проект для детализации по этапам.</p>
    </>}
  </div>;
}
