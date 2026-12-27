import type {TicketListItem as Ticket} from '@/entities/types';
import type {TaskViewItem as Task} from '@/entities/task/view';
import {STATUS_MAP} from '@/entities/ticket/presentation';
import {STATUS_LABEL} from '@/widgets/task-analytics/model/config';
import {isCurrentlyOverdue} from '@/widgets/task-analytics/lib/helpers';
import {spent,hours} from '@/widgets/task-gantt/stageHours';

export type WorkRow = {
  id:string; title:string; number:string; link:string; status:string;
  agent:string; agentId?:string|null; reporter:string; reporterId?:string|null;
  project:string; projectId?:string|null; active:boolean; done:boolean;
  waiting:boolean;reply?:boolean; approved?:string|null; late:boolean; time:number; plan?:number;
  task:boolean; ticket?:Ticket; date:string;
};
const person=(u:Ticket['reporter'])=>u?.full_name?.trim() || u?.username || 'Имя не указано';

export function ticketRow(t:Ticket):WorkRow {
  const done=['resolved','closed'].includes(t.status);
  const active=!done && !['rejected','canceled'].includes(t.status);
  return {id:t.id,title:t.title,number:t.number,link:'/tickets/'+encodeURIComponent(t.number),
    task:false,project:t.project?.name||'Без проекта',projectId:t.project?.id||t.project_id,
    status:STATUS_MAP[t.status]?.label||t.status,agent:t.assignee?person(t.assignee):'Без исполнителя',
    agentId:t.assignee?.id,reporter:person(t.reporter),reporterId:t.reporter?.id||t.reporter_id,
    active,done,reply:t.status==='waiting',waiting:t.status==='pending_approval',approved:t.approved_at,time:0,
    late:active && Date.now()-Date.parse(t.updated_at)>=72*3600000,date:t.created_at};
}

export function taskRows(tasks:Task[],tickets:Ticket[],names:Map<string,string>,now:number):WorkRow[]{
  const byId=new Map(tickets.map(t=>[t.id,t]));
  return tasks.map(t=>{
    const ref=t.ticket_id||t.source_ticket?.id;
    const ticket=ref?byId.get(ref):undefined;
    return {id:t.id,title:t.title,number:t.number,link:'/tasks/'+t.id,status:STATUS_LABEL[t.status],
      task:true,project:t.project?.name||t.project_name||ticket?.project?.name||(t.project_id?'Проект без названия':'Без проекта'),
      projectId:t.project_id,agentId:t.assignee_id,agent:t.assignee_id?names.get(t.assignee_id)||'Имя не указано':'Без исполнителя',
      reporterId:ticket?.reporter?.id,reporter:ticket?person(ticket.reporter):ref?'Заявка недоступна':'Без заявки',ticket,
      done:t.status==='done',active:!['done','cancelled'].includes(t.status),waiting:t.status==='to_review',
      late:isCurrentlyOverdue(t),time:spent(t,now),plan:t.estimated_hours==null?undefined:Number(t.estimated_hours),date:t.created_at};
  });
}
export const total=(rows:WorkRow[])=>rows.reduce((s,r)=>s+r.time,0);
export const duration=(n:number)=>hours(n)+' ч';
export type Group='agent'|'reporter'|'project'|'status';
export function breakdown(rows:WorkRow[],key:Group){
  const buckets=new Map<string,WorkRow[]>();
  for(const r of rows){
    const id=(key==='status'?r.status:r[(key+'Id') as 'agentId'|'projectId'|'reporterId'])||r[key];
    const items=buckets.get(id)??[];
    items.push(r);
    buckets.set(id,items);
  }
  return [...buckets].map(([id,items])=>({id,label:items[0][key],items,
    active:items.filter(i=>i.active).length,done:items.filter(i=>i.done).length,
    approved:items.filter(i=>i.approved).length,waiting:items.filter(i=>i.waiting).length,
    late:items.filter(i=>i.late).length,time:total(items)}))
    .sort((a,b)=>b.active-a.active||b.items.length-a.items.length);
}
