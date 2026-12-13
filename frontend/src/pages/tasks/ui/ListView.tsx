import { useState } from 'react';
import { ChevronRight, Layers } from 'lucide-react';
import type { SimpleUser, CounterpartyCustomer, TaskStatus } from '@/entities/types';
import type { TaskViewColumn, TaskViewItem } from '../model/types';
import { CM, ST_LABEL } from '../model/config';
import { parentIdOf } from '../lib/taskHierarchy';
import { completedLate, fmtHours, getDueTimestamp, overdue } from '../lib/taskUtils';
import { PriBadge, Ava } from './TaskBadges';
import { TaskRelations } from './TaskRelations';
import './taskList.css';

type RowProps = {
  umap: Map<string, SimpleUser | CounterpartyCustomer>;
  onView: (task: TaskViewItem) => void;
};

function TaskRow({ task, umap, onView }: RowProps & { task: TaskViewItem }) {
  const [expanded, setExpanded] = useState(false);
  const assignee = task.assignee_id ? umap.get(task.assignee_id) : null;
  const reviewer = task.reviewer_id ? umap.get(task.reviewer_id) : null;
  const name = assignee?.full_name || assignee?.username;
  const parent = task.parentSummary;
  const children = task.subtasks?.length ?? 0;
  const links = (task.relatedTasks ?? task.related_tasks)?.length ?? 0;
  const due = getDueTimestamp(task.due_date);
  const late = overdue(task);
  const date = due == null ? null : new Date(due);
  const today = date?.toDateString() === new Date().toDateString();
  const label = date?.toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'short',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });

  return (
    <>
      <tr className="task-line" onClick={() => onView(task)}>
        <td className="task-name">
          <div className="flex items-start gap-2">
            <button type="button" aria-expanded={expanded}
              aria-label={`${expanded ? 'Скрыть' : 'Показать'} подробности задачи ${task.number}`}
              className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--hover-3)]"
              onClick={event => { event.stopPropagation(); setExpanded(!expanded); }}>
              <ChevronRight className={`size-4 transition-transform ${expanded ? 'rotate-90' : ''}`} />
            </button>
            <div className="min-w-0">
              <button type="button" onClick={event => { event.stopPropagation(); onView(task); }}
                className="block text-left font-semibold leading-6 [overflow-wrap:anywhere] hover:underline">
                {task.title}
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span className="font-mono break-all">#{task.number}</span>
                {parent ? (
                  <button type="button" title={parent.title} className="max-w-full truncate hover:underline"
                    onClick={event => { event.stopPropagation(); onView(parent); }}>
                    ↳ Подзадача #{parent.number}
                  </button>
                ) : parentIdOf(task) ? <span>Подзадача</span> : null}
                {(children > 0 || links > 0) && (
                  <button type="button" aria-expanded={expanded} className="hover:underline"
                    onClick={event => { event.stopPropagation(); setExpanded(!expanded); }}>
                    {[children && `Подзадачи · ${children}`, links && `Связи · ${links}`].filter(Boolean).join('  ·  ')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </td>
        <td><span className="inline-flex items-center gap-2 text-xs font-medium">
          <span className={`size-2 shrink-0 rounded-full ${CM[task.status].dot}`} />{ST_LABEL[task.status]}
        </span></td>
        <td><PriBadge p={task.priority} /></td>
        <td className="task-owner">
          {name ? <span className="flex min-w-0 items-center gap-2" title={name}>
            <Ava name={name} url={assignee?.avatar_url} sz="xs" />
            <span className="truncate">{name}</span>
          </span> : <span className="text-[var(--text-secondary)]">{task.assignee_id ? 'Исполнитель неизвестен' : 'Не назначен'}</span>}
        </td>
        <td className="task-date">
          <span className={late ? 'font-semibold text-red-500' : ''}>
            {today ? 'Сегодня' : label || 'Без срока'}
            {late && <small className="block">Просрочено</small>}
            {task.status === 'done' && completedLate(task) && <small className="block">С опозданием</small>}
          </span>
        </td>
      </tr>
      {expanded && <tr className="task-extra"><td colSpan={5}>
        <div className="space-y-3 px-4 py-4">
          {task.description && <p className="whitespace-pre-line break-words">{task.description}</p>}
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[var(--text-secondary)]">
            <span>План · {fmtHours(task.estimated_hours)}</span>
            <span>Факт · {fmtHours(task.actual_hours)}</span>
            <span>Проверяет · {reviewer?.full_name || reviewer?.username || '—'}</span>
            {task.story_points != null && <span>Сложность · {task.story_points} SP</span>}
          </div>
          <TaskRelations task={task} onView={onView} />
        </div>
      </td></tr>}
    </>
  );
}

export function ListView({ columns, more, moreCol, ...rowProps }: RowProps & {
  columns: TaskViewColumn[];
  more: (status: TaskStatus) => void;
  moreCol: TaskStatus | null;
}) {
  const tasks = columns.flatMap(column => column.tasks.items);
  const remaining = columns.filter(column => column.tasks.has_next);
  if (!tasks.length && !remaining.length) return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--text-secondary)]">
      <Layers className="size-8" />
      <p>Нет задач для выбранных условий</p>
    </div>
  );

  return (
    <div data-scroll-area="list" className="task-list h-full overflow-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm text-[var(--text-primary)]">
      <table className="w-full table-fixed text-left">
        <thead className="sticky top-0 z-10 bg-[var(--bg-card)] text-xs text-[var(--text-secondary)]">
          <tr>
            <th>Задача · {tasks.length}</th>
            <th>Статус</th>
            <th>Приоритет</th>
            <th>Исполнитель</th>
            <th>Срок</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map(task => <TaskRow key={task.id} task={task} {...rowProps} />)}
        </tbody>
      </table>
      {remaining.length > 0 && <div className="flex flex-wrap gap-3 p-4">
        {remaining.map(({ status }) => (
          <button type="button" key={status} disabled={!!moreCol} onClick={() => more(status)}
            className="rounded-md border border-[var(--border-color)] px-3 py-2 hover:bg-[var(--hover-2)]">
            {moreCol === status ? 'Загрузка…' : `Показать ещё · ${ST_LABEL[status]}`}
          </button>
        ))}
      </div>}
    </div>
  );
}
