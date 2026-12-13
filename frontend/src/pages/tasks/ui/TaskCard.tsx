import { memo } from 'react';
import { CalendarDays, Eye, FolderOpen, Milestone, Paperclip, Plus, Ticket } from 'lucide-react';
import { parentIdOf } from '../lib/taskHierarchy';
import { overdue, fmtTaskDue } from '../lib/taskUtils';
import type { TCardProps } from '../model/types';
import { PriBadge, ComplexityBadge, Ava } from './TaskBadges';
import { TaskRelations } from './TaskRelations';

export const TCard = memo(function TCard({
  task: t, umap, dragging, highlighted, onDS, onDE, onView, onCreateSubtask,
}: TCardProps) {
  const assignee = t.assignee_id ? umap.get(t.assignee_id) : null;
  const name = assignee?.full_name || assignee?.username || assignee?.email;
  const due = fmtTaskDue(t);
  const overdueTask = overdue(t);

  return (
    <div
      data-task-id={t.id}
      data-parent-id={parentIdOf(t) ?? undefined}
      tabIndex={0}
      onKeyDown={event => {
        if (event.key === 'Enter' && event.target === event.currentTarget) onView(t);
      }}
      draggable
      onDragStart={event => {
        event.dataTransfer.effectAllowed = 'move';
        onDS(t.id, t.status);
      }}
      onDragEnd={onDE}
      onClick={() => onView(t)}
      className={`group relative flex cursor-pointer flex-col gap-2.5 rounded-lg border bg-[var(--bg-card)] px-3.5 py-3
        text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:shadow-sm focus-visible:outline-2
        ${highlighted ? 'border-emerald-500' : 'border-[var(--border-color)]'}
        ${dragging ? 'z-50 opacity-40' : ''}`}
    >
      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <span className="min-w-0 truncate font-mono" title={t.number}>#{t.number}</span>
        {highlighted && <span className="font-semibold text-emerald-700 dark:text-emerald-400">Перенесено</span>}
        <button
          type="button"
          onClick={event => {
            event.stopPropagation();
            onCreateSubtask(t);
          }}
          title="Создать подзадачу"
          aria-label="Создать подзадачу"
          className="-my-1 -mr-1 ml-auto rounded p-1 hover:bg-[var(--hover-3)] hover:text-[var(--text-primary)]"
        >
          <Plus className="size-4" />
        </button>
      </div>

      <h4 className="line-clamp-2 break-words text-base font-bold leading-snug">{t.title}</h4>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--text-secondary)]">
        <PriBadge p={t.priority} />
        {t.story_points != null && <ComplexityBadge v={t.story_points} />}
        {t.due_date && (
          <span title={t.due_date} className={`ml-auto inline-flex items-center gap-1 tabular-nums ${overdueTask ? 'font-bold text-red-700 dark:text-red-300' : ''}`}>
            <CalendarDays className="size-3.5" />{due}
          </span>
        )}
      </div>

      <TaskRelations task={t} onView={onView} />

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-color)] pt-2.5 text-xs text-[var(--text-secondary)]">
        {assignee ? (
          <div className="flex min-w-0 items-center gap-1.5" title={name}>
            <Ava name={name} url={assignee.avatar_url} sz="xs" />
            <span className="truncate">{name}</span>
          </div>
        ) : <span>Без исполнителя</span>}
        <div className="flex shrink-0 items-center gap-2">
          {!!t.attachments?.length && <span className="inline-flex items-center gap-1" title="Вложения"><Paperclip className="size-3.5" />{t.attachments.length}</span>}
          {t.ticket_id && <Ticket className="size-3.5" aria-label="Заявка" />}
          {t.project_id && <FolderOpen className="size-3.5" aria-label="Проект" />}
          {t.stage_id && <Milestone className="size-3.5" aria-label="Этап" />}
          {t.reviewer_id && <Eye className="size-3.5" aria-label="Назначен проверяющий" />}
        </div>
      </div>
    </div>
  );
});
