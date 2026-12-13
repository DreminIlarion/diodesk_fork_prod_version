import { useState, useMemo } from 'react';
import { ChevronRight, Plus, Search, Filter, Milestone, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type EffectiveStatus, type SortKey, type SortDir } from '../model/types';
import { effectiveStatus, formatShort, shortName, stageWorkdays } from '../lib/helpers';
import { SectionCard } from './SectionCard';
import { EmptyState } from './EmptyState';
import { inputCls, STATUS } from '../model/config';
import { StageNumber } from './StageNumber';
import { StatusBadge } from './StatusBadge';
import { Avatar } from './Avatar';
import { AssigneeAvatars } from './AssigneeAvatars';

/* ═══════════════════════════════════════════════════════════════
   TABLE VIEW
   ═══════════════════════════════════════════════════════════════ */
export function TableView({ stages, users, onOpen, onCreate }: {
  stages: ProjectStageResponse[]; users: UsersMap;
  onOpen: (stage: ProjectStageResponse) => void; onCreate: () => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<EffectiveStatus | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('order');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let result = stages.filter(s => {
      if (statusFilter !== 'all' && effectiveStatus(s) !== statusFilter) return false;
      if (!q) return true;
      const responsible = s.responsible_id ? users[s.responsible_id]?.full_name ?? '' : '';
      const assignees = (s.assignee_ids ?? []).map(id => users[id]?.full_name ?? '').join(' ');
      return [s.name, s.description ?? '', responsible, assignees, String(s.execution_order)]
        .some(v => v.toLowerCase().includes(q));
    });

    result = [...result].sort((a, b) => {
      let av: string | number = '', bv: string | number = '';
      switch (sortKey) {
        case 'order': av = a.execution_order; bv = b.execution_order; break;
        case 'name': av = a.name; bv = b.name; break;
        case 'status': av = effectiveStatus(a); bv = effectiveStatus(b); break;
        case 'responsible':
          av = a.responsible_id ? users[a.responsible_id]?.full_name ?? '' : '';
          bv = b.responsible_id ? users[b.responsible_id]?.full_name ?? '' : '';
          break;
        case 'dates': av = a.planned_start ?? ''; bv = b.planned_start ?? ''; break;
        case 'duration': av = a.planned_duration_days ?? 0; bv = b.planned_duration_days ?? 0; break;
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return result;
  }, [stages, users, search, statusFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const SortIcon = ({ column }: { column: SortKey }) =>
    sortKey !== column ? <ArrowUpDown className="w-3.5 h-3.5 opacity-30" /> :
      sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-[var(--accent)]" /> :
        <ArrowDown className="w-3.5 h-3.5 text-[var(--accent)]" />;

  if (!stages.length) {
    return (
      <SectionCard title="Этапы проекта" description="Планирование и контроль выполнения" icon={Milestone}>
        <EmptyState
          icon={Milestone} title="Этапов пока нет"
          description="Создайте первый этап, чтобы начать планирование проекта."
          action={<ActionButton onClick={onCreate} className="px-5 py-3 text-sm"><Plus className="w-4 h-4" /> Создать этап</ActionButton>}
        />
      </SectionCard>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-[var(--border-color)]">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Название, сотрудник, номер..." className={`${inputCls} pl-11`} />
        </div>
        <Select value={statusFilter} onValueChange={v => setStatusFilter(v as EffectiveStatus | 'all')}>
          <SelectTrigger className="w-[190px] h-12 rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] px-4 text-sm text-[var(--text-primary)]">
            <Filter className="w-4 h-4 mr-2 text-[var(--text-muted)]" />
            <SelectValue placeholder="Все статусы" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все статусы</SelectItem>
            {(Object.keys(STATUS) as EffectiveStatus[]).map(s => (
              <SelectItem key={s} value={s}>{STATUS[s].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ActionButton onClick={onCreate} className="px-4 py-3 text-sm font-semibold">
          <Plus className="w-4 h-4" /> Создать этап
        </ActionButton>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1150px]">
          <thead>
            <tr className="border-b border-[var(--border-color)] bg-[var(--hover-1)]">
              {([
                ['order', '№'], ['name', 'Этап'], ['status', 'Статус'],
                ['dates', 'Плановые сроки'], ['responsible', 'Ответственный'],
              ] as [SortKey, string][]).map(([key, label]) => (
                <th key={key} className="px-5 py-4 text-left">
                  <button onClick={() => toggleSort(key)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                    {label} <SortIcon column={key} />
                  </button>
                </th>
              ))}
              <th className="px-5 py-4 text-left text-xs font-semibold text-[var(--text-muted)]">Исполнители</th>
              <th className="px-5 py-4 text-left">
  <button onClick={() => toggleSort('duration')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
    Дни / Часы <SortIcon column="duration" />
  </button>
</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {!filtered.length ? (
              <tr><td colSpan={8}><EmptyState icon={Search} title="Ничего не найдено" description="Измените поисковый запрос или фильтр" /></td></tr>
            ) : filtered.map(stage => {
              const responsible = stage.responsible_id ? users[stage.responsible_id] : null;
              const eff = effectiveStatus(stage);
              return (
                <tr key={stage.id} onClick={() => onOpen(stage)}
                  className="group cursor-pointer border-b border-[var(--border-color)] last:border-0 hover:bg-[var(--hover-2)] transition-colors">
                  <td className="px-5 py-4"><StageNumber order={stage.execution_order} /></td>
                  <td className="px-5 py-4 min-w-[220px]">
                    <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">{stage.name}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-1">{stage.description || 'Без описания'}</p>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge status={stage.status} small />
                      {eff === 'overdue' && <StatusBadge status="overdue" small />}
                    </div>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-sm text-[var(--text-secondary)]">
                    {formatShort(stage.planned_start)} — {formatShort(stage.planned_end)}
                  </td>
                  <td className="px-5 py-4">
                    {responsible ? (
                      <div className="flex items-center gap-2">
                        <Avatar name={responsible.full_name} size="sm" />
                        <span className="max-w-[150px] truncate text-sm text-[var(--text-secondary)]">{shortName(responsible.full_name)}</span>
                      </div>
                    ) : <span className="text-sm text-[var(--text-muted)]">Не назначен</span>}
                  </td>
                  <td className="px-5 py-4"><AssigneeAvatars ids={stage.assignee_ids} users={users} /></td>
                  <td className="px-5 py-4 text-sm text-[var(--text-secondary)] whitespace-nowrap">
  {(() => {
  const wd = stageWorkdays(stage);
  return wd != null ? `${wd} дн. / ${wd * 8} ч` : '—';
})()}
</td>
                  <td className="px-4 py-4">
                    <ChevronRight className="w-4 h-4 text-[var(--text-disabled)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--border-color)] text-xs text-[var(--text-muted)]">
        <span>Показано {filtered.length} из {stages.length}</span>
        <span>Нажмите на этап для просмотра</span>
      </div>
    </div>
  );
}
