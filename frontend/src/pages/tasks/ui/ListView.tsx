import { GripVertical } from 'lucide-react';
import { useStageBranches } from '@/widgets/task-gantt/useStageBranches';
import { BoardGantt } from './BoardGantt';
import { useMemo, useState } from 'react';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { ChevronDown, ChevronRight, Layers } from 'lucide-react';
import type { SimpleUser, CounterpartyCustomer, TaskStatus } from '@/entities/types';
import type { TaskViewColumn, TaskViewItem } from '../model/types';
import { CM, ST_LABEL } from '../model/config';
import { duration, runningTime, useWorkClock, workMinutes } from './TaskTime';
import { parentIdOf, taskTree } from '../lib/taskHierarchy';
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

const shortDue = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'});
const fullDue = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',year:'numeric'});

function TaskRow({ movers,task, umap, onView, depth = 0, guides = [], summary, count, toggle, folded, now }: RowProps & {
  movers?:ReturnType<typeof useStageBranches>;task: TaskViewItem; now: number; depth?: number; guides?: boolean[]; summary?: {count:number;done:number}; count?: number; folded?: boolean; toggle?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const assignee = task.assignee_id ? umap.get(task.assignee_id) : null;
  const timer = runningTime(task,now);
  const reviewer = task.reviewer_id ? umap.get(task.reviewer_id) : null;
  const name = assignee?.full_name || assignee?.username;
  const parent = task.parentSummary;
  const inherited = depth>0 && parent && parent.project_id===task.project_id &&
    parent.stage_id===task.stage_id && parent.ticket_id===task.ticket_id;
  const due = getDueTimestamp(task.due_date);
  const late = overdue(task);
  const date = due == null ? null : new Date(due);
  const today = date?.toDateString() === new Date().toDateString();
  const label = date && Number.isFinite(date.getTime())
    ? (date.getFullYear() === new Date().getFullYear() ? shortDue : fullDue).format(date)
    : undefined;

  return (
    <>
      <tr {...movers?.target(task.stage_id||'',task)} className="task-line"  style={{"--indent": guides.length*18+"px"} as React.CSSProperties} data-branch={!!count} data-child={depth > 0} onClick={() => onView(task)}>
        <td className="task-name">
          <div className="task-indent">
            {movers&&<button className="bm-handle" aria-label={'Перенести '+task.number} onClick={e=>e.stopPropagation()} {...movers.dragProps(task)}><GripVertical size={17}/></button>}{movers?.lift(task)}
            {depth>10 && <small>Ур. {depth+1}</small>}
            {guides.map((continues,i)=><i key={i} aria-hidden className="tree-guide"
              data-next={continues} data-end={i===guides.length-1}/>)}
            {count ? <button type="button" className="tree-toggle" aria-expanded={!folded}
              aria-label={`${folded ? 'Показать' : 'Скрыть'} подзадачи ${task.number}`}
              onClick={e=>{ e.stopPropagation(); toggle?.(); }}>
              <ChevronRight className={folded ? '' : 'rotate-90'} size={16}/>
            </button> : !depth && <span aria-hidden className="tree-spacer"/>}
            <div className="min-w-0">
              <button type="button" className="task-open" title={task.title}
                onClick={event => {event.stopPropagation(); onView(task);}}>{task.title}</button>
              {(!inherited || !!count) && <div className="task-caption">
                {!!count && <button aria-expanded={!folded} onClick={event=>{event.stopPropagation();toggle?.();}}>
                  {summary ? 'Подзадачи · '+summary.count : 'Подзадачи · '+count}</button>}
                {!!summary?.count && <span className="branch-summary" title="Выполнено подзадач на всех уровнях">Готово · {summary.done}</span>}
                {!depth && parentIdOf(task) && (parent ?
                  <button title={parent.title} onClick={e=>{e.stopPropagation();onView(parent);}}>↳ {parent.number}</button>
                  : <span>Подзадача</span>)}
                {!inherited && <><span title={task.project?.name ?? task.project_name ?? undefined}>{task.project?.name || task.project_name || task.source_ticket?.title || '#'+task.number}</span>
                {task.stage_name && <span title={task.stage_name}>/ {task.stage_name}</span>}</>}
              </div>}
            </div>
            {movers?.plus(task.stage_id||'',task)}
          </div>
        </td>
        <td className="task-state"><span className="tree-status"><i className={CM[task.status].dot}/>{ST_LABEL[task.status]}</span></td>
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
        <td className="task-time" title={'План · '+fmtHours(task.estimated_hours)+(timer ? ' / Таймер · '+timer : '')}>
          <span>{duration(workMinutes(task))}</span>
          {timer && <i aria-label="Таймер запущен"/>}
        </td>
        <td className="task-more-cell">
          <button type="button" className="task-expand" aria-expanded={expanded}
            title="Подробности" aria-label={`${expanded?'Скрыть':'Показать'} подробности задачи ${task.number}`}
            onClick={e=>{e.stopPropagation();setExpanded(!expanded);}}><ChevronDown size={18}/></button>
        </td>
      </tr>
      {expanded && <tr className="task-extra"><td colSpan={6}>
        <div className="space-y-3 px-4 py-4">
          <div className="flex flex-wrap gap-3 items-center"><strong>#{task.number}</strong><PriBadge p={task.priority}/>
            {timer && <span>Таймер · {timer} (отдельно от факта)</span>}</div>
          <TaskOrigin task={task}/>
          <h4 className="font-semibold">Описание задачи</h4>
          {task.description ? <TicketDescriptionContent text={task.description}
            className="task-rendered text-base text-[var(--text-primary)] leading-7"/>
            : <p>Описание не заполнено</p>}
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[var(--text-secondary)]">
            <span>План · {fmtHours(task.estimated_hours)}</span>
            <span>Факт · {duration(workMinutes(task))}</span>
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
  const tasks = useMemo(()=>columns.flatMap(column => column.tasks.items),[columns]);
  const [mode, setMode] = useEntryState<'tree'|'status'|'gantt'>('tasks-list-mode', 'tree');
  const tree = mode !== 'status';
  const movers=useStageBranches(tasks,'','task-list');
  const folded=movers.fold;
  const setFolded=(next:Set<string>)=>movers.save([...next]);
  const timers = tasks.filter(task=>task.status==='in_progress' && task.working_since).length;
  const now = useWorkClock(timers>0);
  const fullTree = useMemo(()=>taskTree(mode==='tree'?tasks:[],new Set()),[tasks,mode]);
  const {rows:allRows,branches}=fullTree;
  const rows=mode==='tree' && folded.size?taskTree(tasks,folded).rows:allRows;
  const families: (typeof rows)[] = [];
  if (mode === 'tree') {
    for (const row of rows) {
      if (!row.depth && (row.count || families[families.length-1]?.[0].count || !families.length)) families.push([]);
      families[families.length-1].push(row);
    }
  }

  const totals = new Map<string,{count:number; done:number}>();
  let root = '';
  for (const row of allRows) {
    if (!row.depth) {
      root = row.task.id;
      totals.set(root,{count:0,done:0});
    } else {
      const stats = totals.get(root)!;
      stats.count++;
      if (row.task.status==='done') stats.done++;
    }
  }
  const anyFolded = [...branches.keys()].some(id=>folded.has(id));
  const remaining = columns.filter(column => column.tasks.has_next);
  if (!tasks.length && !remaining.length) return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--text-secondary)]">
      <Layers className="size-8" />
      <p>Нет задач для выбранных условий</p>
    </div>
  );

  return (
    <div data-scroll-area="list" className="task-list rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm text-[var(--text-primary)]">
      {mode!=='gantt'&&movers.bar}
      <div className="tree-tools">
        <button aria-pressed={mode==='tree'} onClick={()=>setMode('tree')}>Иерархия</button>
        <button aria-pressed={mode==='status'} onClick={()=>setMode('status')}>По статусам</button>
        <button aria-pressed={mode==='gantt'} onClick={()=>setMode('gantt')}>Гант</button>
        {mode==='tree' && !!branches.size && <button onClick={()=>setFolded(new Set(branches.keys()))}>Только главные</button>}
        {mode==='tree' && anyFolded && <button onClick={()=>setFolded(new Set())}>Развернуть все</button>}
        {mode==='tree' && allRows.some(r=>r.depth>1) && <button onClick={()=>setFolded(new Set(allRows.filter(r=>r.depth && r.count).map(r=>r.task.id)))}>
          Один уровень
        </button>}
        <span>{remaining.length ? 'Загружено' : 'Задач'} · {tasks.length}　Факт · {duration(tasks.reduce((sum,t)=>sum+workMinutes(t),0))}</span>
      </div>
      {mode==='gantt' && <BoardGantt tasks={tasks} {...rowProps} pending={!!remaining.length}/>}
      <table className="w-full table-fixed text-left">
        {mode!=='gantt' && <thead className="bg-[var(--bg-card)] text-xs text-[var(--text-secondary)]">
          <tr>
            <th>Задача</th><th>Статус</th><th>Исполнитель</th><th>Срок</th>
            <th title="Сохранённые трудозатраты">Факт</th><th aria-label="Подробности"/>
          </tr>
        </thead>}
        {mode==='tree' && families.map(family => <tbody key={family[0].task.id} className="tree-body" data-family={!!family[0].count}>{family.map(({task,depth,count,guides}) =>
          <TaskRow movers={movers} key={task.id} task={task} depth={depth} guides={guides} summary={totals.get(task.id)} count={count} now={now}
            folded={folded.has(task.id)} toggle={()=>movers.toggle(task.id)} {...rowProps}/>
        )}</tbody>)}
        {columns.map(({status,tasks:group}) => {
          if (tree && !group.has_next) return null;
          if (!group.items.length && !group.has_next) return null;
          const open = !collapsed.includes(status);
          return <tbody key={status}>
            {!tree && <tr className="task-group"><td colSpan={6}>
              <button type="button" aria-expanded={open} onClick={() => setCollapsed(current =>
                open ? [...current,status] : current.filter(item => item !== status))}>
                <ChevronRight className={open ? 'rotate-90' : ''} size={16}/>
                <span className={`size-2 rounded-full ${CM[status].dot}`}/>
                {ST_LABEL[status]} <b>{group.items.length}{group.has_next && ' из ' + group.total_items}</b>
              </button>
            </td></tr>}
            {!tree && open && group.items.map(task => <TaskRow movers={movers} now={now} key={task.id} task={task} {...rowProps} />)}
            {(tree || open) && group.has_next && <tr className="task-more"><td colSpan={6}>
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
