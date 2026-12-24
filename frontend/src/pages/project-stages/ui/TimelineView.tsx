import { useRef, useState } from 'react';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { STATUS } from '../model/config';
import { Download, CalendarDays } from 'lucide-react';
import exportTimelineToExcel from '@/features/export-timeline/exportTimelineToExcel';
import type { ProjectStageResponse } from '@/entities/types';
import type { UsersMap, TimelineScale } from '../model/types';
import { sortStages, parseDate, actualEnd, formatShort } from '../lib/helpers';
import { StageRecords } from './StageRecords';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { EmptyState } from './EmptyState';

const scales = {fit:'Весь проект', days:'Дни', weeks:'Недели', months:'Месяцы'} as const;
type Scale = TimelineScale | 'fit';
const day = (date:Date) => Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()) / 86400000;
const dateAt = (n:number) => new Date(n*86400000);
const label = (n:number, month=false) => dateAt(n).toLocaleDateString('ru-RU',{
  timeZone:'UTC', ...(month ? {month:'short',year:'2-digit'} : {day:'2-digit',month:'2-digit'}),
});

export function TimelineView(props: Parameters<typeof StageTimeline>[0]) {
  const {stages,projectId,onOpen} = props;
  const [id,select] = useEntryState('timeline-stage','');
  const allowed = useAuthStore(s=>canViewTasks(s.user));
  const stage = allowed && stages.find(item=>item.id===id);
  return <>
    {allowed && !!stages.length && <div className="st-panel flex flex-wrap items-center gap-3 p-4">
      <label htmlFor="timeline-scope" className="font-semibold">Показать на графике</label>
      <select id="timeline-scope" className="min-w-0 max-w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-2"
        value={stage ? stage.id : ''} onChange={e=>select(e.target.value)}>
        <option value="">Все этапы проекта</option>
        {sortStages([...stages]).map(s=><option key={s.id} value={s.id}>Задачи · {s.execution_order}. {s.name}</option>)}
      </select>
      {stage && <button className="st-secondary" onClick={()=>onOpen(stage)}>Открыть этап →</button>}
    </div>}
    {stage ? <StageRecords key={stage.id} projectId={projectId} stageId={stage.id} gantt/> : <StageTimeline {...props}/>}
  </>;
}

function StageTimeline({ stages, users, projectId, onOpen }: {
  stages: ProjectStageResponse[];
  users: UsersMap;
  projectId: string;
  onOpen: (stage: ProjectStageResponse) => void;
}) {
  const [scale, setScale] = useEntryState<Scale>('phase-scale','fit');
  const [lateOnly, setLateOnly] = useEntryState('phase-late',false);
  const scroll = useRef<HTMLDivElement>(null);
  const [periods,setPeriods] = useState<boolean | null>(null);
  const today = day(new Date());
  const rows = sortStages([...stages]).flatMap(stage=>{
    const from = parseDate(stage.planned_start);
    const to = parseDate(stage.planned_end);
    if (!from || !to || day(to)<day(from)) return [];
    const start = parseDate(stage.started_at);
    const end = actualEnd(stage);
    const actual = start && end && day(end)>=day(start) ? {a:day(start),b:day(end)} : null;
    const b = day(to);
    const closed = stage.status==='completed' || stage.status==='skipped';
    const delta = (closed && end ? day(end) : today)-b;
    const overdue = !closed && delta>0;
    const note = stage.status==='skipped' ? 'Пропущен' :
      closed ? !end ? 'Завершён' : delta>0 ? 'Сдан позже на '+delta+' дн.' : delta<0 ? 'Сдан раньше на '+(-delta)+' дн.' : 'Сдан в срок' :
      overdue ? 'Просрочен на '+delta+' дн.' : delta===0 ? 'Срок сегодня' :
      !start && day(from)>today ? 'До начала '+(day(from)-today)+' дн.' : 'До срока '+(-delta)+' дн.';
    return [{stage,a:day(from),b,actual,overdue,note}];
  });
  const ids = new Set(rows.map(r=>r.stage.id));
  const missing = stages.filter(s=>!ids.has(s.id));
  const missingLinks = missing.length>0 && <details className="chart-missing">
    <summary>Без полного планового периода · {missing.length}</summary>
    {missing.map(s=><button key={s.id} onClick={()=>onOpen(s)}>{s.name} →</button>)}
  </details>;
  if (!rows.length) return <><EmptyState icon={CalendarDays} title="Нет этапов с датами"
    description="Укажите начало и окончание этапа, чтобы увидеть его на графике."/>{missingLinks}</>;
  const late = rows.filter(r=>r.overdue);
  const datesOnly = periods ?? (late.length===rows.length && rows.every(r=>!r.actual));
  const limited = !datesOnly && lateOnly && late.length>0;
  const visible = limited ? late : rows;
  const first = Math.min(...rows.map(r=>Math.min(r.a,r.actual?.a ?? r.a)));
  const last = Math.max(...rows.map(r=>Math.max(r.b,r.actual?.b ?? r.b,r.overdue && !datesOnly ? today : r.b)));
  const days = last-first+1;
  const includesToday = today>=first && today<=last;
  function showToday() {
    const box = scroll.current;
    const names = box?.querySelector('b')?.offsetWidth ?? 0;
    if (box) box.scrollLeft = (box.scrollWidth-names)*(today-first+.5)/days-(box.clientWidth-names)/2;
  }
  const position = (n:number)=>100*(n-first)/days+'%';
  const span = (a:number,b:number)=>({left:position(a),width:100*(b-a+1)/days+'%'});
  const ticks:number[] = [];
  if (scale==='months') {
    const d = dateAt(first);
    d.setUTCDate(1);
    while (d.getTime()/86400000<=last) {
      ticks.push(Math.max(first,d.getTime()/86400000));
      d.setUTCMonth(d.getUTCMonth()+1);
    }
    if (ticks.length>1 && ticks[1]-first<20) ticks.shift();
  } else {
    const step = scale==='fit' ? Math.ceil(days/6) : scale==='weeks' ? 7 : 1;
    for(let n=first;n<=last;n+=step) ticks.push(n);
  }
  const width = scale==='fit' ? 0 : days*({days:60,weeks:13,months:4}[scale]);
  return <section className="st-chart" data-scale={scale} aria-label="График этапов">
    <div className="st-between chart-summary">
      <strong>{dateAt(first).toLocaleDateString('ru',{timeZone:'UTC'})} — {dateAt(last).toLocaleDateString('ru',{timeZone:'UTC'})}</strong>
      <div className="st-buttons">
        <button aria-pressed={datesOnly} onClick={()=>setPeriods(true)}>Периоды</button>
        <button aria-pressed={!datesOnly && !limited} onClick={()=>{setPeriods(false);setLateOnly(false);}}>Все · {rows.length}</button>
        <button disabled={!late.length} aria-pressed={limited} onClick={()=>{setPeriods(false);setLateOnly(!limited);}}>Просрочены · {late.length}</button>
      </div>
    </div>
    <div className="st-between">
      <div className="st-buttons">
        {(Object.keys(scales) as Scale[]).map(s=><button key={s} aria-pressed={scale===s} onClick={()=>setScale(s)}>{scales[s]}</button>)}
      </div>
      <div className="st-buttons">
        {includesToday && scale!=='fit' && <button onClick={showToday}>К сегодняшней дате</button>}
      <button className="st-secondary" onClick={()=>exportTimelineToExcel(visible.map(r=>r.stage),users,projectId)}><Download size={16}/>Excel</button></div>
    </div>
    <div className="chart-key">
      <span>План</span><span>Фактический период</span><span>После срока</span>
      {!datesOnly && visible.some(r=>r.overdue && !r.actual) && <small className="chart-unstarted">┄ Просрочен без даты начала</small>}
      {includesToday && <small>┊ Сегодня · {label(today)}</small>}
    </div>
    <div className="chart-scroll" ref={scroll} key={scale}>
      <div style={{minWidth:'calc(var(--names) + '+width+'px)'}}>
        <div className="chart-row"><b>Этап</b>
          <div className="chart-axis">{ticks.map(n=><span key={n} style={{left:position(n)}}>{label(n,scale==='months')}</span>)}</div>
        </div>
        {visible.map(({stage:s,a,b,actual,note,overdue})=>{
          const dates = formatShort(s.planned_start)+' — '+formatShort(s.planned_end);
          const title = s.name+' · '+STATUS[s.status].label+' · '+note+' · План '+dates+(actual ? ' · Факт '+label(actual.a)+' — '+label(actual.b) : '');
          return <button key={s.id} className="chart-row" title={title} aria-label={title} onClick={()=>onOpen(s)}>
            <b>{s.execution_order}. {s.name}<small>{dates}</small><small data-late={!datesOnly && overdue}>{datesOnly ? STATUS[s.status].label : note}</small></b>
            <div className="chart-track">
              {ticks.map(n=><i key={n} style={{left:position(n)}}/>)}
              <span style={span(a,b)}/>
              {!datesOnly && overdue && !actual && <em style={span(b+1,today)}/>}
              {actual && actual.a<=b && <span className="chart-actual" style={span(actual.a,Math.min(actual.b,b))}/>}
              {actual && actual.b>b && <span className="chart-late" style={span(Math.max(actual.a,b+1),actual.b)}/>}
              {includesToday && <i title="Сегодня" className="chart-today" style={{left:position(today+.5)}}/>}
            </div>
          </button>;
        })}
      </div>
    </div>
    {missingLinks}
  </section>;
}
