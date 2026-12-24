import { notificationsApi, ticketsApi } from '@/entities/api/client';
import type { TicketListItem, Comment, TaskKanbanItem, TaskStatus } from '@/entities/types';
import { TASK_STATUS_LABELS } from '@/entities/types';
import { STATUS_MAP } from '@/entities/ticket/presentation';
import { collectPages } from '@/shared/lib/pagination';

export type Visit = {at:number; tasks:Record<string,TaskStatus>; tickets:Record<string,string>};
export type Change = {
  key:string; time:number; kind:'chat'|'ticket'|'task'; title:string; action:string;
  url:string; actor?:string; actorId?:string; observed?:boolean; batch?:{title:string;url:string}[];
};
export function previous(key:string):Visit|null {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v?.at && v.tasks && v.tickets ? v : null;
  } catch {return null;}
}
const status = (s:string)=>STATUS_MAP[s]?.label || s;
const ticketUrl = (t:TicketListItem)=>'/tickets/'+encodeURIComponent(t.number);
const title = (t:TicketListItem)=>t.number+' · '+t.title;

export function taskChanges(items:TaskKanbanItem[],before:Visit|null,uid:string) {
  const events:Change[] = [];
  if (!before) return events;
  for (const t of items) {
    if (t.assignee_id!==uid) continue;
    const old = before.tasks[t.id];
    if (old===t.status) continue;
    events.push({key:'task-'+t.id,time:Date.now(),observed:true,kind:'task',title:t.number+' · '+t.title,
      url:'/tasks/'+t.id,action:old ? TASK_STATUS_LABELS[old]+' → '+TASK_STATUS_LABELS[t.status] : 'Вам назначена задача'});
  }
  return events;
}

export async function ticketChanges(rows:TicketListItem[],uid:string,staff:boolean,before:Visit|null,signal:AbortSignal) {
  const fortnight = Date.now()-14*86400000;
  const since = Math.min(before?.at ?? fortnight,fortnight);
  const events:Change[]=[];
  let failures = 0;
  const known = new Map(rows.map(t=>[t.id,t]));
  const statusIds = new Set<string>();
  const check = ()=>signal.throwIfAborted();
  try {
    const notices = await collectPages((page,size)=>notificationsApi.getAll(page,size,false,signal));
    for (const n of notices.items) {
      const d = n.data;
      if (!d || Date.parse(n.created_at)<=since) continue;
      const t = known.get(d.ticket_id);
      if (!t) continue;
      let action = '';
      if (n.type==='ticket_status_changed') {
        action = status(d.old_status)+' → '+status(d.new_status);
        statusIds.add(t.id);
      } else if (n.type==='ticket_assigned') {
        action = d.assignee_id===uid?'Вам назначена заявка':d.assignee_id?'Изменён исполнитель':'Исполнитель снят';
      } else if (n.type==='ticket_created') action = 'Создана заявка';
      if (action) events.push({key:n.id,time:Date.parse(n.created_at),kind:'ticket',title:title(t),action,
        actorId:d.changed_by || d.assigned_by,url:ticketUrl(t)+'?tab=history'});
    }
  } catch {check(); failures++;}
  const jobs: Array<()=>Promise<void>> = [];
  if (!staff) for (const e of events) {
    if (!e.actorId || e.actorId===uid) continue;
    const t = rows.find(row=>e.url===ticketUrl(row)+'?tab=history');
    if (!t || t.assignee?.id===e.actorId || t.reporter?.id===e.actorId) continue;
    jobs.push(async()=>{
      const page = await ticketsApi.getHistory(t.id,1,100);
      e.actor = page.items.find(entry=>entry.actor_id===e.actorId && entry.actor_full_name)?.actor_full_name ?? undefined;
    });
  }
  for (const t of rows) {
    const old = before?.tickets[t.id];
    if (old && old!==t.status && !statusIds.has(t.id)) jobs.push(async()=>{
      const change:Change = {key:'status-'+t.id,time:Date.now(),observed:true,kind:'ticket',
        title:title(t),action:status(old)+' → '+status(t.status),url:ticketUrl(t)+'?tab=history'};
      events.push(change);
      const history = await ticketsApi.getHistory(t.id,1,100);
      const event = history.items.find(e=>e.changes?.new_status===t.status && Date.parse(e.occurred_on)>since);
      if (event) Object.assign(change,{actor:event.actor_full_name,actorId:event.actor_id,time:Date.parse(event.occurred_on),observed:false});
    });
    if (staff && t.assignee?.id!==uid && t.reporter?.id!==uid && t.created_by!==uid) continue;
    if (['closed','canceled','rejected'].includes(t.status) && Date.parse(t.updated_at)<since) continue;
    jobs.push(async()=>{
      const messages = (await collectPages((page,size)=>{
        check();
        return ticketsApi.getComments(t.id,{page,size});
      })).items;
      const seen = new Set<string>();
      const incoming:Comment[] = [];
      for (const m of messages) {
        check();
        if (seen.has(m.id)) continue;
        seen.add(m.id);
        if (m.reply_count) {
          const replies = await collectPages((page,size)=>{
            check();
            return ticketsApi.getCommentReplies(m.id,{page,size});
          });
          messages.push(...replies.items);
        }
        if (m.author_id!==uid && m.type==='public' && Date.parse(m.created_at)>since) incoming.push(m);
      }
      incoming.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
      const last = incoming[0];
      if (!last) return;
      const count = incoming.filter(m=>Date.parse(m.created_at)>(before?.at ?? since)).length || incoming.length;
      events.push({key:'chat-'+t.id,time:Date.parse(last.created_at),kind:'chat',url:ticketUrl(t)+'?tab=chat',
        title:title(t),actor:last.author_full_name || undefined,actorId:last.author_id,
        action:count===1?'Сообщение в чате':'Последнее сообщение · всего '+count});
    });
  }
  async function worker() {
    while (jobs.length) {
      check();
      try {await jobs.shift()!();} catch {check();failures++;}
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  return {events,failures};
}
