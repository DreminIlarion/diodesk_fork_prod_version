import type { ProjectStageResponse as Stage } from '@/entities/types';
import type { TaskViewItem as Task } from '@/entities/task/view';
import { stageWorkdays } from './workdays';

const hourFormat = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
export const dateKey=(v?:string|null)=>!v?'':v.length===10?v:new Date(v).toLocaleDateString('sv-SE');
export const dateText=(v?:string|null)=>dateKey(v).split('-').reverse().join('.') || '—';
export const hours=(v:number)=>hourFormat.format(v);
export function spent(t:Task,now:number) {
  const running=t.status==='in_progress' && t.working_since ? Math.max(0,now-Date.parse(t.working_since))/3600000 : 0;
  return Number(t.actual_hours || 0)+running;
}
export function metrics(s:Stage|undefined,tasks:Task[],now:number) {
  const days=s && stageWorkdays(s);
  const budget=days==null?null:days*8;
  let fact=0,estimate=0,missing=0;
  for(const t of tasks){
    fact+=spent(t,now);
    if(t.status==='cancelled')continue;
    if(t.estimated_hours==null)missing++;
    else estimate+=Number(t.estimated_hours);
  }
  return {budget,fact,estimate,missing,pct:budget ? Math.round(fact/budget*1000)/10:null};
}
export function conflict(t:Task,s:Stage|undefined,today:string){
  if(!s || t.status==='cancelled')return '';
  const end=dateKey(s.planned_end), start=dateKey(s.planned_start);
  const due=dateKey(t.due_date), began=dateKey(t.started_at);
  if(start && ((t.planned_start && t.planned_start<start)||(began && began<start)||(due && due<start)))return 'До начала этапа';
  if(end && (dateKey(t.planned_start)>end || due>end || dateKey(t.completed_at)>end || (t.status!=='done' && today>end)))return 'За сроком этапа';
  return '';
}
