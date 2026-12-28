import type { TicketListItem as Ticket } from '@/entities/types';

export const elapsed = (stamp:string) => {
  const hours = Math.max(0,Math.floor((Date.now()-Date.parse(stamp))/3600000));
  return hours>=24 ? Math.floor(hours/24)+' дн.' : hours ? hours+' ч' : 'менее часа';
};
const inactive = (t:Ticket)=>Date.now()-Date.parse(t.updated_at)>=72*3600000;
const urgent = (t:Ticket)=>t.priority==='critical' || t.status==='reopened';
const closed = (t:Ticket)=>['closed','rejected','canceled','Закрыт'].includes(t.status);

export function homeQueue(tickets:Ticket[],staff:boolean,uid:string) {
  const active = tickets.filter(t=>!closed(t) && (!staff || t.status!=='resolved'));
  const mine = (t:Ticket)=>t.assignee?.id===uid;
  const score = (t:Ticket)=>staff
    ? urgent(t)?0 : !t.assignee ? 1 : mine(t) && inactive(t)?2 : mine(t)?3 : 4
    : t.status==='waiting'?0 : t.status==='resolved'?1 : 2;
  active.sort((a,b)=>score(a)-score(b) || (staff
    ? Date.parse(a.updated_at)-Date.parse(b.updated_at)
    : Date.parse(b.updated_at)-Date.parse(a.updated_at)));
  return {active};
}
