import { ArrowUpLeft, Link2 } from 'lucide-react';
import { parentIdOf } from '../lib/taskHierarchy';
import { CM, ST_LABEL } from '../model/config';
import type { TaskViewItem } from '../model/types';

type Props = { task: TaskViewItem; onView: (task: TaskViewItem) => void };

function Branch({ task, onView, parent = false }: Props & { parent?: boolean }) {
  const label = parent ? 'Родительская задача' : 'Подзадача';
  const description = `${label} #${task.number} · ${task.title} · ${ST_LABEL[task.status]}`;

  return (
    <button
      type="button"
      className="relative flex w-full min-w-0 items-center gap-1.5 rounded py-1 pr-1 text-left hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)]"
      onClick={event => {
        event.stopPropagation();
        onView(task);
      }}
      title={description}
      aria-label={description}
    >
      {parent ? (
        <ArrowUpLeft aria-hidden className="size-3.5 shrink-0" />
      ) : (
        <span aria-hidden className="absolute -left-3 top-0 h-1/2 w-2 rounded-bl border-b border-l border-[var(--border-strong)]" />
      )}
      <span className="max-w-[45%] shrink-0 truncate font-mono text-[13px]">#{task.number}</span>
      <span className="min-w-0 flex-1 truncate font-medium">{task.title}</span>
      <span className={`size-1.5 shrink-0 rounded-full ${CM[task.status]?.dot}`} />
    </button>
  );
}

export function TaskRelations({ task, onView }: Props) {
  const parentId = parentIdOf(task);
  const count = task.subtasks?.length ?? 0;
  const children = task.childSummaries?.slice(0, 2) ?? [];
  const related = (task.relatedTasks ?? task.related_tasks)?.length ?? 0;
  if (!parentId && !count && !related) return null;

  return (
    <div className="min-w-0 space-y-1.5 rounded-md bg-[var(--hover-2)] px-2.5 py-2 text-xs text-[var(--text-secondary)]">
      {parentId && (
        <div>
          <div className="font-semibold text-[var(--text-primary)]">{task.parentSummary ? 'Родительская задача' : 'Подзадача'}</div>
          {task.parentSummary && <Branch parent task={task.parentSummary} onView={onView} />}
        </div>
      )}
      {count > 0 && (
        <div>
          <div className="font-semibold text-[var(--text-primary)]">Подзадачи <span className="ml-1 tabular-nums">{count}</span></div>
          <div className="relative ml-1 pl-3 before:absolute before:left-0 before:top-0 before:bottom-3 before:border-l before:border-[var(--border-strong)]">
            {children.map(child => <Branch key={child.id} task={child} onView={onView} />)}
          </div>
          {children.length > 0 && count > children.length && (
            <div className="pl-4 text-xs">Ещё {count - children.length} в деталях</div>
          )}
        </div>
      )}
      {related > 0 && <div className="flex items-center gap-1.5 font-semibold"><Link2 className="size-3.5" /> Связанные · {related}</div>}
    </div>
  );
}
