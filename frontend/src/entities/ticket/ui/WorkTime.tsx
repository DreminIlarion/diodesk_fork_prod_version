import {useEffect, useState} from 'react';
import {Timer} from 'lucide-react';
import type {TicketWork} from '@/entities/types';

export function useMinuteClock(active:boolean) {
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    if(!active)return;
    const update=()=>setNow(Date.now());
    update();
    const id=setInterval(update,15000);
    document.addEventListener('visibilitychange',update);
    return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',update)};
  },[active]);
  return now;
}

export function workTime(seconds:number) {
  const minutes=Math.floor(seconds/60);
  if(!minutes)return seconds>0?'< 1 мин':'0 мин';
  return [minutes>=60?Math.floor(minutes/60)+' ч':'',minutes%60?minutes%60+' мин':''].filter(Boolean).join(' ');
}

export function WorkTime({ticket,compact=false,mine,names}:{
  ticket: TicketWork & {status:string; created_at?:string; closed_at?:string|null; resolved_at?:string|null; assignee_id?:string|null;work_breakdown?:Record<string,number>|null};
  compact?:boolean; mine?:number|null; names?:(id:string)=>string;
}){
  const start=Date.parse(ticket.working_since||'');
  const running=ticket.status==='in_progress'&&Number.isFinite(start);
  const now=useMinuteClock(running);
  const live=running?Math.max(0,(now-start)/1000):0;
  const total=(ticket.work_seconds??0)+live;
  const first=ticket.first_worked_at;
  const stamp=first?new Date(first).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):null;
  const partial=ticket.work_partial;
  if(compact&&!first&&!running&&!total&&!partial)return null;
  const time=partial&&!running&&!total?'Нет истории':(partial?'от ':'')+workTime(total);
  if(compact)return <small className="hq-clock">
    {running?'В работе':'Учтено'} · {time}
    {mine!=null && (partial || mine!==(ticket.work_seconds??0)) && ' · На мне '+workTime(mine+live)}
    {stamp && ' · Старт '+stamp}
  </small>;
  const closed = ticket.status==='closed';
  const createdAt = Date.parse(ticket.created_at ?? '');
  const resolvedAt = Date.parse(ticket.resolved_at ?? '');
  const closedAt = Date.parse(ticket.closed_at ?? '');
  const hasResolution = resolvedAt>=createdAt && (!Number.isFinite(closedAt) || resolvedAt<=closedAt);
  const elapsed = ((hasResolution ? resolvedAt : closedAt)-createdAt)/1000;
  const byPerson={...ticket.work_breakdown};
  if(running && ticket.assignee_id)byPerson[ticket.assignee_id]=(byPerson[ticket.assignee_id]??0)+live;
  const other=total-Object.values(byPerson).reduce((sum,n)=>sum+n,0);
  return <section className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
    {closed ? <>
      <h3 className="flex items-center gap-2 font-semibold"><Timer size={18}/>Сроки заявки</h3>
      {elapsed>=0 && <div className="mt-3">
        <p className="text-sm text-[var(--text-secondary)]">{hasResolution?'От создания до решения':'От создания до закрытия'}</p>
        <strong className="text-xl tabular-nums">{workTime(elapsed)}</strong>
      </div>}
      <p className="mt-2 text-sm text-[var(--text-secondary)]">В статусе «В работе»</p>
      <strong>{total>0 || first ? time : 'Время не зафиксировано'}</strong>
      {partial && <p className="text-sm text-[var(--text-secondary)]">История работы неполная.</p>}
    </> : <>
    <h3 className="flex items-center gap-2 font-semibold"><Timer size={18}/>Время работы</h3>
    <div className="mt-2 text-xl font-semibold tabular-nums">{time}</div>
    <p className="text-sm text-[var(--text-secondary)]">{stamp?'Взяли в работу '+stamp:!partial?'Ещё не брали в работу':null}</p>
    <p className="mt-2 text-sm text-[var(--text-secondary)]">
      {running?'Таймер идёт':'Таймер остановлен'} · Учитывается только статус «В работе».
      {partial && ' Для этой заявки доступна только часть истории.'}
    </p>
    </>}
    {names&&ticket.work_breakdown&&total>0&&<details className="mt-3 border-t border-[var(--border-color)] pt-3 text-sm">
      <summary className="cursor-pointer font-medium">По исполнителям</summary>
      {Object.entries(byPerson).map(([id,value])=><div key={id} className="flex items-start justify-between gap-2 mt-2">
        <span className="min-w-0 break-words">{names(id)}</span>
        <b className="shrink-0 tabular-nums">{workTime(value)}</b>
      </div>)}
      {other>0.01&&<p className="mt-2">Без данных об исполнителе · {workTime(other)}</p>}
    </details>}
  </section>;
}
