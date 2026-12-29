import type { ProjectStageResponse as Stage } from '@/entities/types';
import type { TaskViewItem as Task } from '@/entities/task/view';
import {dateKey,dateText} from './stageHours';

export function makeScale(stages:Stage[],tasks:Task[],today:string){
  const dates=[...stages.flatMap(s=>[s.planned_start,s.planned_end,s.started_at,s.completed_at]),
    ...tasks.flatMap(t=>[t.planned_start,t.due_date,t.started_at,t.completed_at])].map(dateKey).filter(Boolean);
  if(!dates.length || tasks.some(t=>t.started_at && !t.completed_at && t.status!=='cancelled') ||
     stages.some(s=>s.started_at && !s.completed_at)) dates.push(today);
  let start=dates[0],end=start;
  for(const date of dates){
    if(date<start)start=date;
    if(date>end)end=date;
  }
  const day=86400000;
  const min=Date.parse(start)-day, span=Date.parse(end)+day-min;
  const at=(d:string)=>(Date.parse(d)-min)*100/span;
  const ticks=Array.from({length:Math.min(6,span/day+1)},(_,i)=>new Date(min+day*Math.round(i*span/day/Math.min(5,span/day))).toISOString().slice(0,10));
  return {at,ticks,today};
}

export function StageScale({scale,stage,task,warning,header}:{scale:ReturnType<typeof makeScale>;stage?:Stage;task?:Task;warning?:string;header?:boolean}){
  const {at,today,ticks}=scale;
  const start=dateKey(stage?.planned_start),end=dateKey(stage?.planned_end);
  const item=task??stage;
  const from=dateKey(item?.started_at);
  const until=dateKey(item?.completed_at) || (from && !['cancelled','skipped','done','completed'].includes(item?.status??'')?today:'');
  const plan=dateKey(task?.planned_start);
  const due=dateKey(task?.due_date);
  function bar(a:string,b:string){
    return {left:at(a)+'%',width:Math.max(0,at(b)-at(a))+'%'};
  }
  return <div className="sp-axis" data-warning={!!warning}>
    {ticks.map(t=><i key={t} style={{left:at(t)+'%'}}>{header && <span>{dateText(t).slice(0,5)}</span>}</i>)}
    {start && end && <div className="sp-window" style={bar(start,end)} title={'План этапа: '+dateText(start)+' — '+dateText(end)}/>}
    {at(today)>=0 && at(today)<=100 && <div className="sp-now" title="Сегодня" style={{left:at(today)+'%'}}/>}
    {plan && <div className="sp-plan" style={bar(plan,due||plan)} title={'План: '+dateText(plan)+' — '+dateText(due)}/>}
    {from && <div className="sp-fact" style={bar(from,until||from)} title={'Факт: '+dateText(from)+' — '+dateText(until)}/>}
    {due && <div className="sp-due" title={'Срок: '+dateText(due)} style={{left:at(due)+'%'}}/>}
    {!header && !plan && !from && !due && task && <small>Нет дат</small>}
  </div>;
}
