import { inPeriod, localDay, type Period } from './period';
import type { AnalyticsTask } from './types';
import { toNumber } from '../lib/helpers';

const dayNumber = (date:string) => Date.parse(date+'T00:00:00Z') / 86400000;
const short = (day:number) => new Date(day*86400000).toLocaleDateString('ru-RU',{
  timeZone:'UTC',day:'2-digit',month:'2-digit',
});

export function activity(tasks:AnalyticsTask[],range:Period) {
  const events = tasks.flatMap(task=>{
    const dates = [{date:task.created_at,done:false}];
    if (task.status==='done' && task.completed_at) dates.push({date:task.completed_at,done:true});
    return dates.filter(e=>inPeriod(e.date,range)).map(e=>({
      task,done:e.done,day:dayNumber(localDay(new Date(e.date))),
    })).filter(e=>Number.isFinite(e.day));
  });
  const last = dayNumber(range.to || localDay(new Date()));
  const first = range.from ? dayNumber(range.from) : events.reduce((n,e)=>Math.min(n,e.day),last);
  const span = last-first+1;
  const step = Math.max(1,Math.ceil(span/12));
  const bins = Array.from({length:Math.ceil(span/step)},(_,i)=>{
    const start = first+i*step;
    const end = Math.min(last,start+step-1);
    const label = (n:number)=>short(n)+(span>365?'.'+new Date(n*86400000).getUTCFullYear():'');
    return {label:label(start),title:label(start)+(end===start?'':' — '+label(end)),
      created:[] as AnalyticsTask[],done:[] as AnalyticsTask[]};
  });
  for (const e of events) bins[Math.floor((e.day-first)/step)]?.[e.done?'done':'created'].push(e.task);
  return {bins,step,max:Math.max(1,...bins.flatMap(b=>[b.created.length,b.done.length]))};
}

export function groupHours(tasks:AnalyticsTask[],group:(t:AnalyticsTask)=>[string,string]) {
  const groups = new Map<string,{name:string;plan:number;fact:number;tasks:AnalyticsTask[]}>();
  for (const t of tasks) {
    const [key,name] = group(t);
    const row = groups.get(key) ?? {name,plan:0,fact:0,tasks:[]};
    row.plan+=toNumber(t.estimated_hours);
    row.fact+=toNumber(t.actual_hours);
    row.tasks.push(t);
    groups.set(key,row);
  }
  return [...groups.values()].sort((a,b)=>b.fact-a.fact || b.plan-a.plan);
}
