import { useMemo } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, CalendarDays, Filter, Search, X, Milestone, PlayCircle, ClockAlert, CheckCircle2 } from 'lucide-react';
import type { ProjectStageResponse } from '@/entities/types';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';

import { useEntryState } from '@/shared/hooks/useEntryState';
import type { UsersMap, EffectiveStatus, SortKey, SortDir } from '../model/types';
import { effectiveStatus, parseDate, shortName, stageWorkdays } from '../lib/helpers';
import { STATUS } from '../model/config';
import { StatusBadge } from './StatusBadge';
import { EmptyState } from './EmptyState';
import { AssigneeAvatars } from './AssigneeAvatars';

const columns = [
  ['order','№'],['name','Этап'],['status','Статус'],['dates','Плановые сроки'],
  ['duration','Длительность'],['responsible','Команда'],
] as const;

export function period(stage: ProjectStageResponse) {
  const start = parseDate(stage.planned_start);
  const end = parseDate(stage.planned_end);
  const date = (d: Date) => d.toLocaleDateString('ru', {day:'numeric', month:'short', year:'numeric'});
  if (!start) return end ? 'До ' + date(end) : 'Сроки не указаны';
  if (!end) return 'С ' + date(start);
  return start.toLocaleDateString('ru', {day:'numeric', month:'short',
    year:start.getFullYear() === end.getFullYear() ? undefined : 'numeric'}) + ' — ' + date(end);
}

export function TableView({ stages, users, onOpen, onCreate }: {
  stages:ProjectStageResponse[]; users:UsersMap;
  onOpen:(s:ProjectStageResponse) => void; onCreate:()=>void;
}) {
  const [filters,setFilters] = useEntryState<{q:string; status:string; key:SortKey; dir:SortDir}>(
    'stage-filters',{q:'',status:'',key:'order',dir:'asc'});
  const {q,status,key,dir} = filters;
  const matches = (s:ProjectStageResponse, value:string) =>
    !value || (value === 'overdue' ? effectiveStatus(s) === value : s.status === value);
  const stats = [
    {value:'',label:'Все',icon:Milestone},
    {value:'active',label:'В работе',icon:PlayCircle},
    {value:'overdue',label:'Просрочены',icon:ClockAlert},
    {value:'completed',label:'Завершены',icon:CheckCircle2},
  ];
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const cell = (s:ProjectStageResponse) => ({
      order:s.execution_order, name:s.name, status:STATUS[effectiveStatus(s)].label,
      responsible:users[s.responsible_id ?? '']?.full_name ?? '', dates:s.planned_start ?? '',
      duration:key === 'duration' ? stageWorkdays(s) ?? 0 : 0,
    })[key];
    return stages.filter(s => matches(s,status) && (!term || [s.name, s.description, s.execution_order,
      ...[s.responsible_id,...(s.assignee_ids ?? [])].map(id => users[id ?? '']?.full_name)]
      .some(value => String(value ?? '').toLowerCase().includes(term))))
      .sort((a,b) => String(cell(a)).localeCompare(String(cell(b)),'ru',{numeric:true}) * (dir === 'asc' ? 1 : -1));
  },[stages,users,q,status,key,dir]);

  if (!stages.length) return <EmptyState icon={Milestone} title="Этапов пока нет"
    description="Добавьте первый этап, укажите сроки и назначьте ответственного."
    action={<button className="st-secondary" onClick={onCreate}>Добавить первый этап</button>}/>;

  return <div className="st-stack st-table">
    <div className="st-quick" role="group" aria-label="Быстрые фильтры">
      {stats.map(({value,label,icon:Icon}) => <button key={value} aria-pressed={status === value}
        onClick={() => setFilters({...filters,status:status === value ? '' : value})}>
        <Icon size={16} className={value ? STATUS[value as EffectiveStatus].text : undefined}/>
        {label}<b>{stages.filter(s => matches(s,value)).length}</b>
      </button>)}
    </div>
    <div className="st-filters">
      <div className="relative min-w-0 flex-1">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"/>
        <input className="w-full pl-11 pr-10" aria-label="Поиск этапов" placeholder="Поиск по этапу или сотруднику"
          value={q} onChange={e => setFilters({...filters,q:e.target.value})}/>
        {q && <button className="absolute right-3 top-1/2 -translate-y-1/2" aria-label="Очистить поиск"
          onClick={() => setFilters({...filters,q:''})}><X size={16}/></button>}
      </div>
      <FilterDropdown label="Статус" placeholder="Все статусы" icon={<Filter size={16}/>}
        value={status} onChange={v => setFilters({...filters,status:v})}
        options={Object.entries(STATUS).map(([value,c]) => ({
          value,label:c.label + ' · ' + stages.filter(s => matches(s,value)).length,dot:c.dot,
        }))}/>
      <div className="st-sort">
        <FilterDropdown label="Сортировка" value={key} placeholder="По порядку"
          options={columns.map(([value,label]) => ({value,label:value === 'order' ? 'Порядок' : label}))}
          onChange={v => setFilters({...filters,key:(v || 'order') as SortKey})}/>
        <button className="st-secondary" aria-label="Изменить направление сортировки"
          onClick={() => setFilters({...filters,dir:dir === 'asc' ? 'desc' : 'asc'})}>
          {dir === 'asc' ? <ArrowUp size={17}/> : <ArrowDown size={17}/>}
        </button>
      </div>
      {(q || status) && <button className="st-reset" onClick={() => setFilters({...filters,q:'',status:''})}>Сбросить</button>}
    </div>
    <section className="st-list" aria-label="Этапы">
      <div className="st-row st-cols">
        {columns.map(([k,label]) => {
          const Icon = key !== k ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown;
          return <button key={k} type="button" aria-pressed={key === k}
            onClick={() => setFilters({...filters,key:k,dir:k === key && dir === 'asc' ? 'desc' : 'asc'})}>
            {label}<Icon size={14}/>
          </button>;
        })}
      </div>
      {!filtered.length && <EmptyState title="Этапы не найдены" icon={Search} description="Измените запрос или сбросьте фильтры."/>}
      {filtered.map(stage => {
        const responsible = users[stage.responsible_id ?? ''];
        const days = stageWorkdays(stage);
        return <article className="st-row st-item" key={stage.id} data-status={effectiveStatus(stage)}>
          <span className="st-index">{stage.execution_order}</span>
          <div className="st-name">
            <button type="button" onClick={() => onOpen(stage)}>{stage.name}</button>
            {stage.description && <p>{stage.description}</p>}
          </div>
          <div className="st-badges">
            <StatusBadge status={stage.status} small/>
            {effectiveStatus(stage) === 'overdue' && <StatusBadge status="overdue" small/>}
          </div>
          <div className="st-dates"><CalendarDays size={15}/>{period(stage)}</div>
          <div className="st-duration">{days != null ? <>{days} дн. <small>· {days*8} ч</small></> : '—'}</div>
          <div className="st-people">
            <span title={responsible?.full_name}>{responsible ? shortName(responsible.full_name) : 'Без ответственного'}</span>
            {!!stage.assignee_ids?.length && <AssigneeAvatars ids={stage.assignee_ids} users={users} max={2}/>}
          </div>
          <ChevronRight className="st-chevron" size={17}/>
        </article>;
      })}
    </section>
  </div>;
}
