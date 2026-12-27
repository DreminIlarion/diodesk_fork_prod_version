import {useEffect,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {ticketDirectory} from '@/entities/api/directories';
import type {TaskViewItem} from '@/entities/task/view';
import type {TicketListItem} from '@/entities/types';
import {taskRows,ticketRow} from './reportModel';
import {WorkPanel} from './WorkPanel';

export function useMinute(){
  const [now,set]=useState(Date.now);
  useEffect(()=>{const timer=setInterval(()=>set(Date.now()),60000);return ()=>clearInterval(timer)},[]);
  return now;
}

type Props={tasks:TaskViewItem[];names:Map<string,string>;tickets?:TicketListItem[]};
export function TaskDesk({tasks,names,tickets}:Props){
  const [scope,choose]=useState<'work'|'linked'|'all'>('work');
  const now=useMinute();
  const ids=new Set(tasks.map(t=>t.ticket_id||t.source_ticket?.id).filter(Boolean));
  const query=useQuery({...ticketDirectory,enabled:!tickets&&(!!ids.size||scope==='all')});
  const feed=(tickets??query.data?.items??[]).filter(t=>ids.has(t.id));
  const rows=taskRows(tasks,feed,names,now);
  return <>
    {!tickets&&<div className="wp-tabs">
      <button aria-pressed={scope==='work'} onClick={()=>choose('work')}>Задачи · {tasks.length}</button>
      <button aria-pressed={scope==='linked'} onClick={()=>choose('linked')}>Связанные заявки · {feed.length}</button>
      <button aria-pressed={scope==='all'} onClick={()=>choose('all')}>Все доступные заявки</button>
    </div>}
    {scope==='all'&&<p className="wp-note">Все доступные заявки без фильтров задач и периода.</p>}
    {!tickets&&(!!ids.size||scope==='all')&&query.isPending?<p role="status">Загружаем связанные заявки…</p>:
      !tickets&&query.isError?<button onClick={()=>void query.refetch()}>Не удалось загрузить заявки. Повторить</button>:
      scope!=='work'?<WorkPanel key={scope} rows={(scope==='all'?query.data?.items??[]:feed).map(ticketRow)}/>:<WorkPanel key="tasks" rows={rows} tasks single={!!tickets}/>}
  </>;
}
