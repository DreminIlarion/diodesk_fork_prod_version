import * as XLSX from 'xlsx';
import { parentIdOf, taskTree } from '@/entities/task/hierarchy';
import { ST_LABEL } from '@/entities/task/labels';
import { conflict, dateKey, metrics, spent } from './stageHours';
import type { ExportData } from './GanttExport';

const state = {active:'В работе',planned:'Запланирован',on_hold:'На паузе',completed:'Завершён',skipped:'Пропущен'};
const priority = {low:'Низкий',medium:'Средний',high:'Высокий',critical:'Критический'};
const day = 86400000;
const dayNumber = (s?:string|null) => s ? Date.parse(dateKey(s))/day : NaN;
const dateCell = (s?:string|null) => Number.isFinite(dayNumber(s)) ? new Date(dateKey(s)+'T00:00:00') : null;
const round = (v:number) => Math.round(v*100)/100;
type Cell = string|number|Date|null;
type Period = {title:string;start:number;end:number;kind:string};

export function buildGantt({stages,tasks,users,project}:ExportData) {
  const now=Date.now();
  const today=dateKey(new Date(now).toISOString());
  const book=XLSX.utils.book_new();
  const name=(id?:string|null)=>id?users[id]?.full_name || 'Имя недоступно':'Не назначен';
  const byId=new Map(tasks?.map(t=>[t.id,t]));
  const stageIds=new Set(stages.map(s=>s.id));
  const periods:Period[]=[];
  const projectName=project||tasks?.find(t=>t.project?.name)?.project?.name||tasks?.[0]?.project_name||'';
  const dates=['План с','План по','Факт с','Факт по'];
  const summary:Cell[][]=[['Проект','Этап','Статус','Ответственный',...dates,'Критерии приёмки','Описание',
    ...(tasks?['Задач','Бюджет, ч','Оценка задач, ч','Факт, ч','Расход часов, %']:[])]];
  const details:Cell[][]=[['Этап','Номер','Родитель','Уровень','Название','Статус','Приоритет','Исполнитель','Проверяющий',
    ...dates,'Оценка, ч','Факт, ч','Сроки относительно этапа','Заявка','Описание']];
  function add(title:string, start?:string|null, end?:string|null, actual?:string|null, finish?:string|null, ongoing=false){
    periods.push({title,kind:'План',start:dayNumber(start),end:dayNumber(end)},
      {title,kind:'Факт',start:dayNumber(actual),end:dayNumber(finish || (ongoing && actual ? today : null))});
  }
  for(const s of [...stages,undefined]){
    const items=(tasks??[]).filter(t=>s?t.stage_id===s.id:!t.stage_id||!stageIds.has(t.stage_id));
    if(!s&&!items.length) continue;
    const label=s?s.execution_order+'. '+s.name:'Без этапа';
    const {budget,fact,estimate,pct}=metrics(s,items,now);
    summary.push([projectName,label,s?state[s.status]:'',s?name(s.responsible_id):'',
      dateCell(s?.planned_start),dateCell(s?.planned_end),dateCell(s?.started_at),dateCell(s?.completed_at),
      s?.completion_criteria?.join(' • ')||'',s?.description||'',
      ...(tasks?[items.length,budget,round(estimate),round(fact),pct]:[])]);
    add(label,s?.planned_start,s?.planned_end,s?.started_at,s?.completed_at,s?.status==='active');
    for(const {task:t,depth} of taskTree(items,new Set()).rows){
      const parent=parentIdOf(t);
      const title='  '.repeat(depth+1)+t.number+' · '+t.title;
      add(title,t.planned_start,t.due_date,t.started_at,t.completed_at,!['cancelled','done'].includes(t.status));
      details.push([label,t.number,parent?byId.get(parent)?.number||t.parentSummary?.number||'Вне выборки':'',depth+1,
        t.title,ST_LABEL[t.status],priority[t.priority],name(t.assignee_id),name(t.reviewer_id),
        dateCell(t.planned_start),dateCell(t.due_date),dateCell(t.started_at),dateCell(t.completed_at),
        t.estimated_hours==null?null:Number(t.estimated_hours),round(spent(t,now)),
        conflict(t,s,today),t.ticket_number||t.source_ticket?.number||'',t.description||'']);
    }
  }
  const boundaries=periods.flatMap(p=>[p.start,p.end]).filter(Number.isFinite);
  const from=boundaries.reduce((a,b)=>Math.min(a,b),Infinity);
  const to=boundaries.reduce((a,b)=>Math.max(a,b),-Infinity);
  const step=to-from<93?1:Math.max(1,Math.ceil((to-from+1)/112/7))*7;
  const ticks=Array.from({length:boundaries.length?Math.floor((to-from)/step)+1:0},(_,i)=>from+i*step);
  const chart:Cell[][]=[[projectName||'Гант',step===1?'Дни':'Шаг, дн. '+step,
    ...ticks.map(t=>dateCell(new Date(t*day).toISOString().slice(0,10)))]];
  for(const p of periods){
    const a=Number.isFinite(p.start)?p.start:p.end;
    const b=Number.isFinite(p.end)?p.end:p.start;
    chart.push([p.title,p.kind,...ticks.map(t=>a<t+step&&b>=t?(p.kind==='План'?'━━━━':'████'):null)]);
  }
  function sheet(title:string, rows:Cell[][], widths:number[], filter=true){
    const ws=XLSX.utils.aoa_to_sheet(rows,{dateNF:'dd"."mm"."yyyy'});
    ws['!cols']=widths.map(wch=>({wch}));
    if(filter && rows.length>1)ws['!autofilter']={ref:ws['!ref']!};
    XLSX.utils.book_append_sheet(book,ws,title);
  }
  sheet('Гант',chart,[55,15,...ticks.map(()=>13)],false);
  sheet('Этапы',summary,[30,42,18,30,15,15,15,15,55,55,12,16,19,14,20]);
  if(tasks)sheet('Задачи',details,[30,22,22,10,60,24,16,30,30,15,15,15,15,15,15,30,25,60]);
  return book;
}

export function downloadGantt(data:ExportData){
  XLSX.writeFile(buildGantt(data),'Гант-'+dateKey(new Date().toISOString())+'.xlsx',{compression:true});
}
