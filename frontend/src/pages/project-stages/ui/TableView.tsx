import { useMemo } from 'react';
import { ArrowDown, ArrowUp, Pencil, Route, List, Filter, Search, X, UserRound } from 'lucide-react';
import type { ProjectStageResponse } from '@/entities/types';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';

import { useEntryState } from '@/shared/hooks/useEntryState';
import type { UsersMap, SortKey, SortDir } from '../model/types';
import { effectiveStatus, shortName, stageWorkdays } from '../lib/helpers';
import { STATUS } from '../model/config';
import { PlanView, period } from './PlanView';
import { EmptyState } from './EmptyState';


const columns = [
  ['order','№'],['name','Этап'],['status','Статус'],['dates','Плановые сроки'],
  ['duration','Длительность'],['responsible','Ответственный'],
] as const;

export function TableView({ compact, onToggle, stages, users, onOpen, onCreate, onEdit }: {
  compact:boolean; onToggle:(compact:boolean)=>void;
  stages:ProjectStageResponse[]; users:UsersMap;
  onOpen:(s:ProjectStageResponse) => void; onCreate:()=>void; onEdit:(s:ProjectStageResponse)=>void;
}) {
  const [filters,setFilters] = useEntryState<{q:string; status:string; owner?:string; key:SortKey; dir:SortDir}>(
    'stage-filters',{q:'',status:'',key:'order',dir:'asc'});
  const {q,status,key,dir,owner=''} = filters;
  const matches = (s:ProjectStageResponse, value:string) =>
    !value || (value === 'overdue' ? effectiveStatus(s) === value : s.status === value);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const cell = (s:ProjectStageResponse) => ({
      order:s.execution_order, name:s.name, status:STATUS[effectiveStatus(s)].label,
      responsible:users[s.responsible_id ?? '']?.full_name ?? '', dates:s.planned_start ?? '',
      duration:key === 'duration' ? stageWorkdays(s) ?? 0 : 0,
    })[key];
    return stages.filter(s => matches(s,status) && (!owner || (s.responsible_id || 'none')===owner) && (!term || [s.name, s.description, s.execution_order,
      ...[s.responsible_id,...(s.assignee_ids ?? [])].map(id => users[id ?? '']?.full_name)]
      .some(value => String(value ?? '').toLowerCase().includes(term))))
      .sort((a,b) => String(cell(a)).localeCompare(String(cell(b)),'ru',{numeric:true}) * (dir === 'asc' ? 1 : -1));
  },[stages,users,q,status,owner,key,dir]);

  const owners = Array.from(new Set(stages.map(s=>s.responsible_id || 'none'))).map(value=>({
    value,label:value==='none'?'Не назначен':users[value]?.full_name ?? 'Недоступен',
  }));
  if (!stages.length) return <PlanView stages={stages} total={0} users={users} onOpen={onOpen} onCreate={onCreate}/>;
  return <div className="st-stack st-table">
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
      <FilterDropdown label="Ответственный" placeholder="Все ответственные" icon={<UserRound size={16}/>}
        searchable value={owner} options={owners} onChange={owner=>setFilters({...filters,owner})}/>
      {(q || status || owner) && <button className="st-reset" onClick={()=>setFilters({...filters,q:'',status:'',owner:''})}>Сбросить</button>}
      <div className="phase-mode" role="group" aria-label="Отображение этапов">
        <button aria-pressed={!compact} onClick={()=>{if(compact) onToggle(false)}}><Route size={16}/>План</button>
        <button aria-pressed={compact} onClick={()=>{if(!compact) onToggle(true)}}><List size={16}/>Список</button>
      </div>
    </div>
    {!filtered.length ? <EmptyState title="Этапы не найдены" icon={Search} description="Измените запрос или сбросьте фильтры."/> :
    !compact ? <PlanView stages={filtered} total={stages.length} users={users} onOpen={onOpen} onCreate={onCreate}/> :
    <section aria-label="Компактный список">
      <div className="st-sort">
        <span>Показано {filtered.length} из {stages.length}</span>
        <FilterDropdown label="По порядку" value={key==="order" ? "" : key} placeholder="По порядку"
          options={columns.filter(([value]) => value !== 'order').map(([value,label]) => ({value,label}))}
          onChange={v => setFilters({...filters,key:(v || 'order') as SortKey})}/>
        <button className="st-secondary" aria-label="Изменить направление сортировки"
          onClick={() => setFilters({...filters,dir:dir === 'asc' ? 'desc' : 'asc'})}>
          {dir === 'asc' ? <ArrowUp size={17}/> : <ArrowDown size={17}/>}
        </button>
      </div>
      <div className="compact-phase compact-head"><span>№</span><span>Этап</span><span>Плановые сроки</span><span>Ответственный</span><span>Статус</span></div>
      {filtered.map(s=>{
        const person = users[s.responsible_id ?? ''];
        return <div className="compact-phase" key={s.id}>
          <span>{s.execution_order}</span>
          <button className="phase-open" onClick={()=>onOpen(s)}>{s.name}</button>
          <span title={period(s)}>{period(s)}</span>
          <span title={person?.full_name}>{person ? shortName(person.full_name) : s.responsible_id ? 'Недоступен' : 'Не назначен'}</span>
          <span data-status={s.status}>{STATUS[s.status].label}{effectiveStatus(s)==='overdue' && <small>Просрочен</small>}</span>
          <button className="stage-edit" onClick={()=>onEdit(s)} aria-label={'Редактировать этап «'+s.name+'»'}><Pencil size={15}/></button>
        </div>;
      })}
    </section>}
  </div>;
}
