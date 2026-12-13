import React from 'react';
import { Plus, Loader2, ChevronDown } from 'lucide-react';
import type { TaskStatus, SimpleUser, CounterpartyCustomer } from '@/entities/types';
import { type TaskViewColumn, type TaskViewItem } from '../model/types';
import { CM, ST_LABEL } from '../model/config';
import { TCard } from './TaskCard';

/* ───────────────── kanban column ───────────────── */
export function KCol({
  col,
  umap,
  isDO,
  dragId,
  highlightTaskId,
  ldMore,
  onDS,
  onDE,
  onDO,
  onDL,
  onDrop,
  onAdd,
  onView,
  onMore,
  onCreateSubtask,
}: {
  col: TaskViewColumn;
  umap: Map<string, SimpleUser | CounterpartyCustomer>;
  isDO: boolean;
  dragId: string | null;
  highlightTaskId: string | null;
  ldMore: boolean;
  onDS: (id: string, f: TaskStatus) => void;
  onDE: () => void;
  onDO: (e: React.DragEvent, s: TaskStatus) => void;
  onDL: () => void;
  onDrop: (e: React.DragEvent, s: TaskStatus) => void;
  onAdd: (s: TaskStatus) => void;
  onView: (t: TaskViewItem) => void;
  onMore: (s: TaskStatus) => void;
    onCreateSubtask: (parent: TaskViewItem) => void;
}) {
  const m = CM[col.status];


  return (
    <div
      onDragOver={(e) => onDO(e, col.status)}
      onDragLeave={onDL}
      onDrop={(e) => onDrop(e, col.status)}
      className={`rounded-lg flex flex-col w-[320px] shrink-0 transition-colors h-full ${isDO ? 'ring-1 ring-inset ring-[var(--accent)] bg-[var(--accent-soft)]' : 'bg-[var(--hover-1)]'
        }`}
    >
      <div className="px-3 pt-2.5 pb-1 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden className={`size-2 rounded-full shrink-0 ${m.dot}`} />
          <span className="text-sm font-bold text-[var(--text-primary)] truncate">
            {ST_LABEL[col.status]}
          </span>
          <span className="rounded-md bg-[var(--hover-3)] px-1.5 py-0.5 text-xs font-bold tabular-nums text-[var(--text-secondary)] shrink-0">
            {col.tasks.total_items}
          </span>
        </div>
        <button
          aria-label={`Создать задачу · ${ST_LABEL[col.status]}`}
          onClick={() => onAdd(col.status)}
          className="p-1.5 rounded-lg hover:bg-[var(--hover-3)] text-[var(--text-primary)]/40 hover:text-[var(--accent)] transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div data-scroll-area={col.status} className="p-2 flex-1 space-y-2 overflow-y-auto scrollbar-thin scrollbar-thumb-[var(--hover-3)] scrollbar-track-transparent">
        {col.tasks.items.length === 0 && !isDO ? (
          <div className="py-6 text-center text-[var(--text-secondary)]">
            <span className="text-xs">{m.empty}</span>
          </div>
        ) : (
          col.tasks.items.map((t) => (
            <TCard
              key={t.id}
              task={t}
              umap={umap}
              dragging={dragId === t.id}
              highlighted={highlightTaskId === t.id}
              onDS={onDS}
              onDE={onDE}
              onView={onView}
              onCreateSubtask={onCreateSubtask}
            />
          ))
        )}

        {isDO && col.tasks.items.length === 0 && (
          <div className="h-24 flex items-center justify-center border-2 border-dashed border-[var(--accent)]/50 rounded-xl bg-[var(--accent)]/10">
            <span className="text-sm font-medium text-[var(--accent)]">
              Отпустите задачу
            </span>
          </div>
        )}

        {col.tasks.has_next && (
          <button
            onClick={() => onMore(col.status)}
            disabled={ldMore}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[var(--text-primary)]/40 hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors disabled:opacity-40"
          >
            {ldMore ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
            Ещё ({Math.max(col.tasks.total_items - col.tasks.items.length, 0)})
          </button>
        )}
      </div>
    </div>
  );
}
