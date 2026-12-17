import { useState, useMemo } from 'react';

import { Calendar, AlertTriangle, Milestone, LayoutGrid, Info } from 'lucide-react';
import type { ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type StageStatus } from '../model/types';
import { sortStages, effectiveStatus, shortName, formatShort, stageWorkdays } from '../lib/helpers';
import { SectionCard } from './SectionCard';
import { EmptyState } from './EmptyState';
import { STATUS } from '../model/config';
import { StageNumber } from './StageNumber';
import { Avatar } from './Avatar';
import { AssigneeAvatars } from './AssigneeAvatars';

/* ═══════════════════════════════════════════════════════════════
   KANBAN BOARD
   ═══════════════════════════════════════════════════════════════ */
export function BoardView({ stages, users, onOpen, onMove }: {
  stages: ProjectStageResponse[];
  users: UsersMap;
  onOpen: (stage: ProjectStageResponse) => void;
  onMove: (id: string, status: StageStatus) => Promise<void>;
}) {
  const columns: StageStatus[] = ['planned', 'active', 'on_hold', 'completed', 'skipped'];

  const [dragId, setDragId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<StageStatus | null>(null);
  const [moving, setMoving] = useState(false);

  const grouped = useMemo(() => {
    const result: Record<StageStatus, ProjectStageResponse[]> = {
      planned: [], active: [], on_hold: [], completed: [], skipped: [],
    };

    sortStages(stages).forEach(s => result[s.status].push(s));
    return result;
  }, [stages]);

  // Переходы, для которых есть соответствующие операции API.
  const allowedTransition = (from: StageStatus, to: StageStatus) => {
    if (from === 'planned') return to === 'active' || to === 'skipped';
    if (from === 'active') return to === 'on_hold' || to === 'completed';
    if (from === 'on_hold') return to === 'active' || to === 'skipped';
    return false;
  };

  const handleDrop = async (status: StageStatus) => {
    const id = dragId;
    setDragId(null);
    setOverColumn(null);

    if (!id || moving) return;

    const stage = stages.find(s => s.id === id);
    if (!stage || !allowedTransition(stage.status, status)) return;

    setMoving(true);
    try { await onMove(id, status); }
    catch { /* Ошибка отображается родителем */ }
    finally { setMoving(false); }
  };

  if (!stages.length) {
    return (
      <SectionCard title="Доска этапов" icon={LayoutGrid}>
        <EmptyState icon={LayoutGrid} title="Нет этапов" />
      </SectionCard>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 px-1">
        <Info className="w-4 h-4 text-[var(--text-muted)]" />
        <p className="text-xs text-[var(--text-muted)]">
          Перетащите этап в доступную колонку или откройте его, чтобы изменить статус.
        </p>
      </div>

      <div className="st-board">
        {columns.map(column => {
          const cfg = STATUS[column];
          const Icon = cfg.icon;
          const items = grouped[column];
          const isOver = overColumn === column;

          const dragged = stages.find(s => s.id === dragId);
          const canDrop = dragged ? allowedTransition(dragged.status, column) : false;

          return (
            <div key={column}
              data-drop={!dragged || dragged.status === column ? undefined : canDrop ? 'yes' : 'no'}
              onDragOver={e => {
                if (!dragged || !canDrop || moving) return;
                e.preventDefault();
                setOverColumn(column);
              }}
              onDragLeave={e => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverColumn(null);
              }}
              onDrop={e => { e.preventDefault(); void handleDrop(column); }}
              className={`min-h-[380px] rounded-2xl border flex flex-col overflow-hidden transition-colors ${isOver && canDrop ? 'border-[var(--accent)] bg-[var(--accent-soft)]' :
                'border-[var(--border-color)] bg-[var(--hover-1)]'
                }`}
            >
              {/* COLUMN HEADER */}
              <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-[var(--border-color)]">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${cfg.text}`} />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{cfg.label}</h3>
                </div>
                <span className="min-w-7 h-7 px-2 rounded-lg bg-[var(--hover-2)] flex items-center justify-center text-xs font-semibold text-[var(--text-secondary)]">
                  {items.length}
                </span>
              </div>

              {/* CARDS */}
              <div className="p-3 space-y-3 flex-1">
                {!items.length && (
                  <div className={`h-28 rounded-xl border border-dashed flex flex-col items-center justify-center ${isOver && canDrop ? 'border-[var(--accent)]/40' : 'border-[var(--border-color)]'
                    }`}>
                    <Milestone className="w-6 h-6 text-[var(--text-disabled)]" />
                    <span className="mt-2 text-xs text-[var(--text-muted)]">
                      {isOver && canDrop ? 'Отпустите этап' : 'Пусто'}
                    </span>
                  </div>
                )}

                {items.map(stage => {
                  const responsible = stage.responsible_id ? users[stage.responsible_id] : null;
                  const late = effectiveStatus(stage) === 'overdue';

                  return (
                    <div
                      key={stage.id}
                      draggable={!moving && stage.status !== 'completed' && stage.status !== 'skipped'}
                      onDragStart={e => {
                        setDragId(stage.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('application/x-stage', stage.id);
                      }}
                      onDragEnd={() => { setDragId(null); setOverColumn(null); }}
                      className={`relative rounded-xl border bg-[var(--bg-card)] p-4 transition-all ${late ? 'border-[var(--accent)]/30' : 'border-[var(--border-color)]'
                        } ${dragId === stage.id ? 'opacity-40' : ''} ${stage.status === 'completed' || stage.status === 'skipped'
                          ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <StageNumber order={stage.execution_order} />
                        {late && <AlertTriangle className="w-4 h-4 text-[var(--accent)]" />}
                      </div>

                      <button onClick={() => onOpen(stage)} className="w-full text-left group after:absolute after:inset-0">
                        <h4 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] leading-5">
                          {stage.name}
                        </h4>
                        <p className="mt-2 text-xs text-[var(--text-muted)] line-clamp-2 leading-5">
                          {stage.description || 'Без описания'}
                        </p>
                      </button>

                      <div className="mt-4 pt-3 border-t border-[var(--border-color)] space-y-3">
                        {responsible && (
                          <div className="flex items-center gap-2">
                            <Avatar name={responsible.full_name} src={responsible.avatar_url} size="xs" />
                            <span className="text-xs text-[var(--text-secondary)] truncate">
                              {shortName(responsible.full_name)}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-[var(--text-muted)]">Исполнители</span>
                          <AssigneeAvatars ids={stage.assignee_ids} users={users} max={2} />
                        </div>

                        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
  <Calendar className="w-3.5 h-3.5" />
  {formatShort(stage.planned_end)}
  {(() => {
  const wd = stageWorkdays(stage);
  return wd != null ? ` · ${wd * 8} ч` : null;
})()}
</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
