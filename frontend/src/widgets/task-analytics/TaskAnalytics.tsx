import {TaskDesk} from '@/widgets/project-report/TaskDesk';
import { useState } from 'react';
import { AlertTriangle, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { useTaskAnalyticsModel } from './model/useTaskAnalyticsModel';
import { formatSignedHours, formatPercent, formatDuration, formatHours, isCurrentlyOverdue, wasCompletedLate, toNumber } from './lib/helpers';
import { STATUS_ORDER, STATUS_COLOR, STATUS_LABEL } from './model/config';
import type { TaskStatus } from '@/entities/types';
import { DateField } from '@/shared/ui/DateField';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { TaskCharts } from './ui/TaskCharts';
import { TeamReport } from './ui/TeamReport';
import { localDay, recent, overlaps, type Period } from './model/period';
import './analytics.css';

export function TaskAnalytics(props: Parameters<typeof useTaskAnalyticsModel>[0]) {
  const [tab,setTab] = useEntryState<'desk'|'overview'|'team'|'charts'>('analytics-desk-tab','desk');
  const [range,setRange] = useEntryState<Period>('analytics-period',{from:'',to:''});
  const limited = !!(range.from || range.to);
  const filtered = limited ? props.tasks.filter(t=>overlaps(t,range)) : props.tasks;
  const {
    loading, error, load, analytics, refreshing, tasks, onTaskOpen
  } = useTaskAnalyticsModel({...props,tasks:filtered});

  const [selection,select] = useState<TaskStatus|'all'|'late'|'missed'|'extra'|'timer'|'hours'|'free'|'unassignedLate'|null>(null);
  const [limit,setLimit] = useState(8);
  function changePeriod(next:Period) {
    setRange(next);
    select(null);
    setLimit(8);
  }
  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[var(--text-secondary)]">
          <Loader2 className="w-7 h-7 animate-spin text-[var(--accent)]" />

          <span className="text-sm">
            Считаем аналитику...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center">
          <AlertTriangle className="w-8 h-8 mx-auto text-red-400" />

          <div className="mt-3 font-semibold text-[var(--text-primary)]">
            Не удалось загрузить
            аналитику
          </div>

          <div className="mt-1 text-sm text-[var(--text-secondary)]">
            {String(error)}
          </div>

          <button
            type="button"
            onClick={() =>
              load()
            }
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--hover-2)] border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)]/70 hover:bg-[var(--hover-3)]"
          >
            <RefreshCw className="w-4 h-4" />
            Повторить
          </button>
        </div>
      </div>
    );
  }


  const a = analytics;
  const late = tasks.filter(isCurrentlyOverdue);
  const extra = a.tasksWithVariance.filter(row=>row.variance>0).map(row=>row.task);
  const free = tasks.filter(t=>!t.assignee_id && !['done','cancelled'].includes(t.status));
  const groups = {unassignedLate:late.filter(t=>!t.assignee_id),
    all: tasks, late, free, extra,
    missed: tasks.filter(wasCompletedLate),
    timer: tasks.filter(t=>t.working_since && t.status==='in_progress'),
    hours: a.tasksWithVariance.map(row=>row.task),
  };
  const labels = {unassignedLate:'Просрочено без исполнителя',
    all:'Все задачи', late:'Просрочено', free:'Без исполнителя', extra:'Сверх плана',
    missed:'Сданы с опозданием', timer:'Активные таймеры', hours:'План и факт',
    ...STATUS_LABEL,
  };
  const active = selection ?? (late.length ? 'late' : extra.length ? 'extra' : 'all');
  const items = active in groups ? groups[active as keyof typeof groups] : tasks.filter(t=>t.status===active);
  const ordered = active==='hours'||active==='extra' ? items : [...items].sort((x,y)=>
    (x.due_date||'9999').localeCompare(y.due_date||'9999'));
  const unplanned = tasks.reduce((sum,t)=>sum+(toNumber(t.estimated_hours)>0 ? 0 : toNumber(t.actual_hours)),0);
  const diff = a.actual-unplanned-a.planned;
  const choose = (key: typeof active) => { select(key); setLimit(8); };
  const max = Math.max(1,...Object.values(a.statusCounts));
  const cards = [
    ['all',tasks.length,'С учётом фильтров'],
    ['done',a.done,Math.round(a.completionPercent)+'% от общего числа'],
    ['late',late.length,'Срок уже прошёл'],
    ['free',free.length,'Среди открытых'],
    ['extra',extra.length,'Превышена оценка'],
  ] as const;
  return <section className="ta-report">
    <header><h2>Аналитика задач</h2>
      <button onClick={load} disabled={refreshing}><RefreshCw size={15} className={refreshing?'animate-spin':''}/>Обновить</button>
    </header>
    <div className="ta-controls">
      <div>
        <button aria-pressed={tab==='desk'} onClick={()=>setTab('desk')}>Сводка</button>
        <button aria-pressed={tab==='overview'} onClick={()=>setTab('overview')}>Сроки и оценки</button>
        <button aria-pressed={tab==='team'} onClick={()=>setTab('team')}>По сотрудникам</button>
        <button aria-pressed={tab==='charts'} onClick={()=>setTab('charts')}>Графики</button>
      </div>
      <div>
        {[0,1,7,30].map((days,i)=>{
          const preset = days ? recent(days) : {from:'',to:''};
          return <button key={days} aria-pressed={preset.from===range.from && preset.to===range.to}
            onClick={()=>changePeriod(preset)}>{['Всё время','Сегодня','7 дней','30 дней'][i]}</button>;
        })}
      </div>
      <div>
        <span>С</span><DateField label="Начало периода" value={range.from} max={range.to||localDay(new Date())}
          onChange={from=>changePeriod({...range,from})}/>
        <span>по</span><DateField label="Конец периода" value={range.to} min={range.from} max={localDay(new Date())}
          onChange={to=>changePeriod({...range,to})}/>
      </div>
    </div>
    {limited && (tab==='overview'||tab==='desk') && <p>Показаны задачи, открытые хотя бы один день за период. Статусы и накопленные часы приведены на сегодня.</p>}
    {tab==='desk' ? <TaskDesk tasks={filtered} names={new Map([...props.users].map(([id,u])=>[id,u.full_name||u.username]))}/> : tab==='charts' ? <TaskCharts {...props} range={range}/> : tab==='team' ? <TeamReport {...props} range={range}/> : !tasks.length ? <p>По выбранным условиям задач нет. Измените фильтры или поиск.</p> : <>
      <div className="ta-metrics">
        {cards.map(([key,count,caption])=><button key={key} aria-pressed={active===key} onClick={()=>choose(key)}>
          <span>{labels[key]}</span><strong className={count ? 'ta-'+key : ''}>{count}</strong><small>{caption}</small>
        </button>)}
      </div>
      {late.some(t=>!t.assignee_id)&&<button className="ta-attention" onClick={()=>choose('unassignedLate')}>
        Просрочено без исполнителя · {late.filter(t=>!t.assignee_id).length} — посмотреть задачи →
      </button>}
      <div className="ta-grid">
        <aside>
          <div className="ta-panel">
            <h3>По статусам</h3>
            {STATUS_ORDER.filter(s=>a.statusCounts[s]).map(s=>
              <button className="ta-status" key={s} onClick={()=>choose(s)} aria-pressed={active===s}>
                {STATUS_LABEL[s]}<i><i className={STATUS_COLOR[s]} style={{width:a.statusCounts[s]/max*100+'%'}}/></i>
                <b>{a.statusCounts[s]}</b>
              </button>)}
          </div>
          <div className="ta-panel">
            <h3>Трудозатраты</h3>
            <button className="ta-pair" onClick={()=>choose('hours')} aria-pressed={active==='hours'}>
              План / факт <b>{formatHours(a.planned)} / {formatHours(a.actual)}</b>
            </button>
            {unplanned>0 && <p>Из них без оценки · {formatHours(unplanned)}</p>}
            {a.planned>0 && <p>Отклонение по оценённым · {formatSignedHours(diff)} ({formatPercent(diff/a.planned*100)})</p>}
            <p>Среднее время выполнения · {a.averageCycleHours==null?'—':formatDuration(a.averageCycleHours)}</p>
            {(['timer','missed'] as const).map(key=><button key={key} className="ta-pair" onClick={()=>choose(key)} aria-pressed={active===key}>
              {labels[key]}<b>{groups[key].length}</b>
            </button>)}
          </div>
        </aside>
        <div className="ta-panel ta-results">
          <header><h3 aria-live="polite">{labels[active]} · {items.length}</h3>
            {active!=='all' && <button onClick={()=>choose('all')}>Все задачи</button>}
          </header>
          {!items.length && <p>В этой группе нет задач</p>}
          {ordered.slice(0,limit).map(t=>{
            const price = active==='hours'||active==='extra';
            const due = t.due_date && new Date(t.due_date.slice(0,10)+'T12:00:00');
            const context = [t.number,t.project?.name,t.stage_name].filter(Boolean).join(' · ');
            return <button className="ta-item" key={t.id} onClick={()=>onTaskOpen?.(t)}>
              <span><small>{context}</small><strong>{t.title}</strong></span>
              <span><small>{STATUS_LABEL[t.status]}</small>
                <b className={!price && isCurrentlyOverdue(t)?'ta-late':''}>
                  {price ? formatHours(toNumber(t.estimated_hours))+' / '+formatHours(toNumber(t.actual_hours))
                    : due ? due.toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'}) : 'Без срока'}
                </b>
              </span><ChevronRight size={16}/>
            </button>;
          })}
          {items.length>limit && <button className="ta-more" onClick={()=>setLimit(limit+10)}>Показать ещё · {items.length-limit}</button>}
        </div>
      </div>
    </>}
  </section>;
}

export default TaskAnalytics;
