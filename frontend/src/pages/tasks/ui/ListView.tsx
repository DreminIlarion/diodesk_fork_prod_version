import { useState } from 'react';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { ChevronRight, Layers } from 'lucide-react';
import type { SimpleUser, CounterpartyCustomer, TaskStatus } from '@/entities/types';
import type { TaskViewColumn, TaskViewItem } from '../model/types';
import { CM, ST_LABEL } from '../model/config';
import { parentIdOf } from '../lib/taskHierarchy';
import { completedLate, fmtHours, getDueTimestamp, overdue } from '../lib/taskUtils';
import { PriBadge, Ava } from './TaskBadges';
import { TaskRelations } from './TaskRelations';
import { TaskOrigin } from './TaskOrigin';
import { TicketDescriptionContent } from '@/entities/ticket/ui/TicketDescriptionContent';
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
                <span className="break-all">#{task.number}</span>
                <button className="task-expand" aria-expanded={expanded}
                  onClick={e => { e.stopPropagation(); setExpanded(!expanded); }}>
                  {expanded ? 'Свернуть' : task.description ? 'Описание' : 'Подробнее'}
                </button>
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
        <td className="task-source"><TaskOrigin task={task}/></td>
        <td className="task-owner">
          {name ? <span className="flex min-w-0 items-center gap-2" title={name}>
            <Ava name={name} url={assignee?.avatar_url} sz="xs" />
            <span className="truncate">{name}</span>
          </span> : <span className="text-[var(--text-secondary)]">{task.assignee_id ? 'Исполнитель неизвестен' : 'Не назначен'}</span>}
        </td>
        <td className="task-date">
          <PriBadge p={task.priority} />
          <span className={late ? 'font-semibold text-red-500' : ''}>
            {today ? 'Сегодня' : label || 'Без срока'}
            {late && <small className="block">Просрочено</small>}
            {task.status === 'done' && completedLate(task) && <small className="block">С опозданием</small>}
          </span>
        </td>
      </tr>
      {expanded && <tr className="task-extra"><td colSpan={4}>
        <div className="space-y-3 px-4 py-4">
          <h4 className="font-semibold">Описание задачи</h4>
          {task.description ? <TicketDescriptionContent text={task.description}
            className="task-rendered text-base text-[var(--text-primary)] leading-7"/>
            : <p>Описание не заполнено</p>}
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
  const [collapsed,setCollapsed] = useEntryState<TaskStatus[]>('collapsed-task-statuses', []);
  const tasks = columns.flatMap(column => column.tasks.items);
  const remaining = columns.filter(column => column.tasks.has_next);
  if (!tasks.length && !remaining.length) return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--text-secondary)]">
      <Layers className="size-8" />
      <p>Нет задач для выбранных условий</p>
    </div>
  );

  return (
    <div data-scroll-area="list" className="task-list rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm text-[var(--text-primary)]">
      <table className="w-full table-fixed text-left">
        <thead className="bg-[var(--bg-card)] text-xs text-[var(--text-secondary)]">
          <tr>
            <th>Задача · {tasks.length}</th>
            <th>Проект, этап и заявка</th>
            <th>Исполнитель</th>
            <th>Приоритет и срок</th>
          </tr>
        </thead>
        {columns.map(({status,tasks:group}) => {
          if (!group.items.length && !group.has_next) return null;
          const open = !collapsed.includes(status);
          return <tbody key={status}>
            <tr className="task-group"><td colSpan={4}>
              <button type="button" aria-expanded={open} onClick={() => setCollapsed(current =>
                open ? [...current,status] : current.filter(item => item !== status))}>
                <ChevronRight className={open ? 'rotate-90' : ''} size={16}/>
                <span className={`size-2 rounded-full ${CM[status].dot}`}/>
                {ST_LABEL[status]} <b>{group.items.length}{group.has_next && ' из ' + group.total_items}</b>
              </button>
            </td></tr>
            {open && group.items.map(task => <TaskRow key={task.id} task={task} {...rowProps} />)}
            {open && group.has_next && <tr className="task-more"><td colSpan={4}>
              <button type="button" disabled={!!moreCol} onClick={() => more(status)}>
                {moreCol === status ? 'Загрузка…' : `Показать ещё · ${ST_LABEL[status]}`}
              </button>
            </td></tr>}
          </tbody>;
        })}
      </table>
    </div>
  );
}
