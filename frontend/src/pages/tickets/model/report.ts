import type { TicketListItem as Row } from '@/entities/types';

export const iso = (d:Date) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function period(days:number) {
  const now = new Date();
  const to = iso(now);
  now.setDate(now.getDate()-days+1);
  return days ? {from:iso(now),to} : {from:'',to:''};
}
export const solved = (t:Row)=>['resolved','closed','Решён','Закрыт'].includes(t.status);
export const withdrawn = (t:Row)=>['rejected','canceled'].includes(t.status);
export const pending = (t:Row)=>!solved(t) && !withdrawn(t);
export const age = (date:string)=>Math.max(0,Math.floor((Date.now()-Date.parse(date))/86400000));
export const percent = (n:number,total:number)=>total ? Math.round(100*n/total)+'%' : '—';

export function groups(rows:Row[],key:(t:Row)=>string) {
  const data = new Map<string,Row[]>();
  for (const t of rows) {
    const id = key(t);
    if (!data.has(id)) data.set(id,[]);
    data.get(id)!.push(t);
  }
  return [...data].sort((a,b)=>b[1].length-a[1].length);
}

const day = (s:string)=>Date.parse(s+'T00:00:00Z')/86400000;
export function timeline(rows:Row[],from:string,to:string) {
  const end = day(to || iso(new Date()));
  const start = from ? day(from) : rows.reduce((min,t)=>Math.min(min,day(iso(new Date(t.created_at)))),end);
  const span = end-start+1;
  const step = Math.max(1,Math.ceil(span/10));
  const label = (n:number)=>new Date(n*86400000).toLocaleDateString('ru-RU',{
    timeZone:'UTC',day:'2-digit',month:'2-digit',year:span>365?'2-digit':undefined,
  });
  const bins = Array.from({length:Math.ceil(span/step)},(_,i)=>{
    const a=start+i*step, b=Math.min(a+step-1,end);
    return {start:label(a),title:a===b?label(a):label(a)+' — '+label(b),items:[] as Row[]};
  });
  for (const t of rows) bins[Math.floor((day(iso(new Date(t.created_at)))-start)/step)]?.items.push(t);
  return bins;
}
