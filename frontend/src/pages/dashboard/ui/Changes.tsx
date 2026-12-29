import {History as EventHistory} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ListChecks, MessageCircle, RefreshCw, Ticket } from 'lucide-react';
import type { TicketListItem } from '@/entities/types';
import { useTaskPages } from '@/entities/task/useTaskPages';
import { staffDirectory } from '@/entities/api/directories';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { previous, taskChanges, ticketChanges, type Visit } from '../model/homeActivity';

const labels = {all:'Все',chat:'Чаты',ticket:'Заявки',task:'Задачи'};
const icons = {chat:MessageCircle,ticket:Ticket,task:ListChecks};
const date = (n:number)=>new Date(n).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

export function Changes({uid,staff,tickets}:{uid:string;staff:boolean;tickets:TicketListItem[]}) {
  const key = 'desk-home-v1:'+uid+(staff?':staff':':client');
  const [visit,remember] = useEntryState(key+'-visit',{before:previous(key),at:Date.now(),documentId:performance.timeOrigin});
  const [snapshot] = useState(()=>visit.documentId===performance.timeOrigin ? visit : {before:previous(key),at:Date.now(),documentId:performance.timeOrigin});
  useEffect(()=>{
    if (visit.documentId!==performance.timeOrigin) remember(snapshot);
  },[visit,remember,snapshot]);
  const [recent,setRecent] = useEntryState(key+'-recent',false);
  const [kind,select] = useEntryState<keyof typeof labels>(key+'-tab','all');
  const [limit,setLimit] = useState(3);
  const [saved,setSaved] = useState(true);
  const recorded = useRef(false);
  const {before,at} = snapshot;
  const board = useTaskPages({type:'my'},{size:20},staff,true);
  const mine = board.data?.pages.flatMap(p=>p.columns.flatMap(c=>c.tasks.items)).filter(t=>t.assignee_id===uid) ?? [];
  const users = useQuery({...staffDirectory,enabled:staff});
  const names = new Map<string,string>();
  for (const t of tickets) for (const person of [t.assignee,t.reporter]) {
    const name=person?.full_name || person?.username;
    if (person && name) names.set(person.id,name);
  }
  for (const u of users.data?.items ?? []) if (u.full_name || u.username) names.set(u.id,u.full_name || u.username!);
  const result = useQuery({
    queryKey:['dashboard','changes',key,at],
    queryFn:({signal})=>ticketChanges(tickets,uid,staff,before,signal),
    staleTime:300000,retry:false,refetchOnWindowFocus:false,
  });
  const ready = !staff || (board.isSuccess && !board.hasNextPage && !board.isFetching);
  useEffect(()=>{
    if (recorded.current || !ready || !result.data || result.data.failures || !uid) return;
    recorded.current = true;
    const snapshot:Visit = {at,tasks:Object.fromEntries(mine.map(t=>[t.id,t.status])),
      tickets:Object.fromEntries(tickets.map(t=>[t.id,t.status]))};
    try {
      if ((previous(key)?.at ?? 0)<at) localStorage.setItem(key,JSON.stringify(snapshot));
    } catch {setSaved(false);}
  },[key,ready,result.data,at,uid,mine,tickets]);
  const cutoff = before && !recent ? before.at : Date.now()-14*86400000;
  const changes = staff ? taskChanges(mine,before,uid) : [];
  const changed = new Set(changes.map(item=>item.key));
  if (recent || !before) {
    const batches = new Map<string,typeof mine>();
    for (const t of mine) {
      if (changed.has('task-'+t.id) || Date.parse(t.updated_at)<=cutoff) continue;
      const key = (t.project_id || '-')+new Date(t.updated_at).toDateString();
      if (!batches.has(key)) batches.set(key,[]);
      batches.get(key)!.push(t);
    }
    for (const [id,items] of batches) {
      items.sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at));
      const first = items[0];
      const batch = items.map(t=>({title:t.number+' · '+t.title,url:'/tasks/'+t.id}));
      changes.push({key:'day-'+id,time:Date.parse(first.updated_at),kind:'task',
        action:items.length===1?'Обновлена ваша задача':'Изменения в задачах · '+items.length,
        title:items.length===1?batch[0].title:first.project?.name || 'Без проекта',
        url:batch[0].url,batch:items.length>1?batch:undefined});
    }
  }
  const events = [...(result.data?.events ?? []),...changes].filter(e=>e.time>cutoff).sort((a,b)=>b.time-a.time);
  const kinds = (Object.keys(labels) as (keyof typeof labels)[]).filter(k=>events.some(e=>e.kind===k));
  const current = kinds.includes(kind) ? kind : 'all';
  const rows = events.filter(e=>current==='all'||e.kind===current);
  const failed = result.isError || !!result.data?.failures || (staff && board.isError);
  const busy = result.isFetching || (staff && board.isFetching);
  return <section className="hd-panel hd-changes">
    <header><h2><EventHistory/>{before && !recent?'Что изменилось':'Последние события'}</h2>
      <button className="hd-refresh" aria-label="Обновить события" disabled={busy} onClick={()=>{
        void result.refetch();
        if (staff) void board.refetch();
      }}><RefreshCw size={17} className={busy?'animate-spin':''}/></button>
    </header>
    <div className="hd-period">
      <small>{before && !recent?'С '+date(before.at):'За последние 14 дней'}</small>
      {before && <button onClick={()=>{setRecent(!recent);select('all');setLimit(3);}}>
        {recent?'С прошлого визита':'За 14 дней'}
      </button>}
    </div>
    {kinds.length > 1 && <div className="hd-tabs">{(['all', ...kinds] as (keyof typeof labels)[]).map(k=>
      <button key={k} aria-pressed={current===k} onClick={()=>{select(k);setLimit(3);}}>
        {labels[k]} <b>{k==='all'?events.length:events.filter(e=>e.kind===k).length}</b>
      </button>)}</div>}
    {!saved && <p>Браузер не сохранил дату визита.</p>}
    {failed && <p role="alert">Часть событий недоступна. Обновите ленту.</p>}
    {!rows.length && !failed && <p role="status">{busy?'Проверяем изменения…':before && !recent ? 'С прошлого визита ничего не изменилось.' : 'За последние 14 дней событий нет.'}</p>}
    {rows.slice(0,limit).map(e=>{
      const Icon = icons[e.kind];
      const name = e.actorId===uid ? 'Вы' : e.actor || names.get(e.actorId || '');
      if (e.batch) return <details key={e.key} className="hd-batch">
        <summary className="hd-event" data-kind="task">
          <i><Icon size={18}/></i>
          <span><small>{e.action}</small><strong>{e.title}</strong></span>
          <time>{date(e.time)}</time><ChevronRight size={16}/>
        </summary>
        {e.batch.map(item=><Link className="hd-mini" state={{fromDashboard:true}} key={item.url} to={item.url}>
          <span>{item.title}</span><ChevronRight size={15}/>
        </Link>)}
      </details>;
      return <Link key={e.key} className="hd-event" data-kind={e.kind} to={e.url} state={{fromDashboard:true}}>
        <i><Icon size={18}/></i>
        <span><small>{name && name+' · '}{e.action}</small><strong>{e.title}</strong></span>
        <time>{e.observed?'С прошлого визита':date(e.time)}</time><ChevronRight size={16}/>
      </Link>;
    })}
    {rows.length>limit && <button className="hd-more" onClick={()=>setLimit(limit+10)}>Ещё события · {rows.length-limit}</button>}
  </section>;
}
