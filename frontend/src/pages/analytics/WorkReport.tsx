import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {ChevronRight} from 'lucide-react';
import {projectDirectory,staffDirectory} from '@/entities/api/directories';
import api from '@/entities/api/transport';
import {workTime} from '@/entities/ticket/ui/WorkTime';
import {useAuthStore} from '@/entities/session/model/authStore';
import {FilterDropdown} from '@/shared/ui/FilterDropdown';
import {DateField} from '@/shared/ui/DateField';
import {useEntryState} from '@/shared/hooks/useEntryState';
import './workReport.css';

type Card = {id:string; kind:'tickets'|'tasks'; number:string|null; title:string|null; seconds:number; running:boolean};
type Person = {employee_id:string; seconds:number; parallel_seconds:number; cards:Card[]};
type Report = {start:string; end:string; tracking_since:string; timezone:string; people:Person[]};
const total=(cards:Card[])=>cards.reduce((sum,c)=>sum+c.seconds,0);

function PersonRow({person,name}:{person:Person;name:string}){
  const [kind,choose]=useState('all');
  const cards=person.cards.filter(c=>kind==='all'||kind===c.kind);
  const tickets=person.cards.filter(c=>c.kind==='tickets');
  const tasks=person.cards.filter(c=>c.kind==='tasks');
  return <details className="wr-person">
    <summary>
      <strong><ChevronRight size={17}/>{name}</strong>
      <span><small>Заявки · {tickets.length}</small>{workTime(total(tickets))}</span>
      <span><small>Задачи · {tasks.length}</small>{workTime(total(tasks))}</span>
      <span><small>Без пересечений</small><b>{workTime(person.seconds)}</b></span>
    </summary>
    <div className="wr-items">
      <div className="wr-tools">
        <div>{[['all','Все'],['tickets','Заявки'],['tasks','Задачи']].map(([key,title])=>
          <button key={key} aria-pressed={kind===key} onClick={()=>choose(key)}>{title}</button>)}</div>
        {person.parallel_seconds>0&&<small>Несколько карточек одновременно · {workTime(person.parallel_seconds)}</small>}
      </div>
      {!cards.length&&<p>По этому типу записей нет.</p>}
      {cards.map(c=>{
        const body=<><span><small>{c.kind==='tickets'?'Заявка':'Задача'} {c.number} {c.running&&' · В работе'}</small>
          {c.title||'Карточка недоступна'}</span><b>{workTime(c.seconds)}</b></>;
        return c.number?<Link key={c.kind+c.id} className="wr-item" to={c.kind==='tickets'?'/tickets/'+encodeURIComponent(c.number):'/tasks/'+c.id}>{body}</Link>:
          <div className="wr-item" key={c.kind+c.id}>{body}</div>;
      })}
    </div>
  </details>;
}

export function WorkReport({accountId}:{accountId:string}){
  const user=useAuthStore(s=>s.user);
  const manager=(user?.roles??[user?.role]).some(r=>r==='support_manager'||r==='admin');
  const [params,setParams]=useSearchParams();
  const project=params.get('scope')||'';
  const [range,change]=useEntryState('card-period',{start:'',end:''});
  const [selected,select]=useEntryState('card-employee-'+accountId,'');
  const projects=useQuery(projectDirectory);
  const staff=useQuery({...staffDirectory,enabled:manager});
  const invalid=!!(range.start&&range.end&&(range.start>range.end||Date.parse(range.end)-Date.parse(range.start)>92*86400000));
  const result=useQuery({
    queryKey:['employee-work',accountId,manager,project,range],
    enabled:!invalid,refetchInterval:60000,retry:1,
    queryFn:async({signal})=>(await api.get<Report>('/api/v1/tasks/employee-work',{signal,
      params:{team:manager,project_id:project||undefined,start:range.start||undefined,end:range.end||undefined}})).data
  });
  const data=result.data;
  const names=new Map(staff.data?.items.map(u=>[u.id,u.full_name||u.username||u.email]));
  const label=(id:string)=>id===accountId?'Я':names.get(id)||'Сотрудник · '+id.slice(0,6);
  const rows=data?.people.filter(p=>!manager||!selected||p.employee_id===selected)??[];
  const start=range.start||data?.start||'';
  const end=range.end||data?.end||'';
  return <section className="wp-box wr">
    <h2>Время по исполнителям</h2>
    <p>В каждой карточке учитывается время в статусе «В работе» при назначенном исполнителе. В последнем столбце одновременные интервалы считаются один раз.</p>
    <div className="wr-tools">
      <FilterDropdown searchable label="Проект" placeholder="Все проекты" value={project}
        options={(projects.data?.items??[]).map(p=>({value:p.id,label:p.name}))}
        onChange={v=>{const next=new URLSearchParams(params);if(v)next.set('scope',v);else next.delete('scope');setParams(next,{replace:true});select('')}}/>
      {manager&&<FilterDropdown searchable label="Исполнитель" placeholder="Все исполнители" value={selected}
        options={(data?.people??[]).map(p=>({value:p.employee_id,label:label(p.employee_id)}))} onChange={v=>select(v||'')}/>}
      С <DateField label="С даты" value={start} onChange={v=>change({start:v,end})}/>
      по <DateField label="По дату" value={end} onChange={v=>change({start,end:v})}/>
      <button onClick={()=>{change({start:'',end:''});select('')}}>Последние 7 дней</button>
    </div>
    {invalid?<p>Выберите период до 93 дней.</p>:result.isError?<p role="alert">Проверьте даты, включая конец периода. <button onClick={()=>void result.refetch()}>Повторить</button></p>:
    !data?<p>Загружаем интервалы…</p>:<>
      <p>Учёт с {new Date(data.tracking_since).toLocaleString('ru-RU',{timeZone:data.timezone,day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})} · {data.timezone}. Ранее накопленные часы остаются в карточках.</p>
      {!rows.length&&<p>За выбранный период нет записей. Измените период или фильтры.</p>}
      {rows.map(person=><PersonRow key={person.employee_id} person={person} name={label(person.employee_id)}/>)}
    </>}
  </section>;
}
