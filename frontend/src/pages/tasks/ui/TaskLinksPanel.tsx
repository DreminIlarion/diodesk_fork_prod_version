import { ActionButton } from '@/shared/ui/ActionButton';
import './taskDetail.css';
import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { ArrowUpLeft, ChevronRight, CornerDownRight, Link2, Loader2, Plus } from 'lucide-react';
import { tasksApi } from '@/entities/api/client';
import type { TaskBrief } from '@/entities/types';
import { canCreateSubtask, parentIdOf } from '../lib/taskHierarchy';
import { CM, ST_LABEL } from '../model/config';
import type { TaskViewItem } from '../model/types';
import { useTaskLinks } from '../model/useTaskLinks';
import { useTaskNavigation } from '../model/useTaskNavigation';
import { TicketDescriptionContent } from '@/entities/ticket/ui/TicketDescriptionContent';
import { LinkTaskForm } from './LinkTaskForm';

type Navigation = ReturnType<typeof useTaskNavigation>;
const action = 'inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)]';

function LinkRow({ id, task, navigation, kind }: {
  id: string;
  task?: TaskBrief;
  navigation?: Navigation;
  kind: 'parent' | 'child' | 'related';
}) {
  const Icon = kind === 'parent' ? ArrowUpLeft : kind === 'child' ? CornerDownRight : Link2;
  const { state } = useLocation();
  const className = `task-relation task-relation--${kind}`;
  const content = (
    <>
      <Icon aria-hidden size={19} />
      <span className="task-relation-title">
        <small>
          {kind === 'parent' && 'Родительская задача '}
          {task && <code>#{task.number}</code>}
        </small>
        <strong>{task?.title || 'Открыть задачу'}</strong>
      </span>
      {task && (
        <span className={`task-relation-status ${CM[task.status]?.chip ?? ''}`}>
          <span className={`size-2 shrink-0 rounded-full ${CM[task.status]?.dot}`} />
          {ST_LABEL[task.status] ?? 'Статус не указан'}
        </span>
      )}
      {navigation?.pending === id ? <Loader2 className="size-4 animate-spin" /> :
        <ChevronRight className="size-4 shrink-0 opacity-50 group-hover:opacity-100" />}
    </>
  );
  return navigation ? (
    <button type="button" className={className} disabled={!!navigation.pending} onClick={() => navigation.open(id)}>
      {content}
    </button>
  ) : (
    <Link className={className} to={`/tasks/${encodeURIComponent(id)}`} state={{ ...state, fromTask: true }}>{content}</Link>
  );
}

function LinkGroup({ links, kind, navigation }: {
  links: ReturnType<typeof useTaskLinks>;
  kind: 'child' | 'related';
  navigation?: Navigation;
}) {
  const [search,setSearch] = useState('');
  const [openOnly,setOpenOnly] = useState(false);
  const [limit,setLimit] = useState(6);
  const [collapsed,setCollapsed] = useState(false);
  if (!links.loading && !links.failed && !links.items.length) return null;
  const ongoing = links.items.filter(t=>!['done','cancelled'].includes(t.status));
  const query = search.trim().toLowerCase();
  const matches = (openOnly?ongoing:links.items).filter(t=>
    ('#'+t.number+' '+t.title+' '+ST_LABEL[t.status]).toLowerCase().includes(query));
  return <div className="task-link-group">
    <button className="task-link-label" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)} type="button">
      <ChevronRight size={16} className={collapsed?'':'rotate-90'}/>
      {kind==='child'?'Подзадачи':'Связанные задачи'}
      {links.loading ? <Loader2 className="size-3 animate-spin"/> : !links.failed && <span>{links.total}</span>}
    </button>
    {!collapsed && !links.loading && <>
      {links.failed && <button type="button" onClick={links.retry} className="w-full p-3 text-sm">Ошибка загрузки · Повторить</button>}
      {links.total>6 && <div className="relation-tools">
        <input type="search" value={search} placeholder="Номер, название или статус" aria-label="Поиск по связям"
          onChange={e=>{setSearch(e.target.value);setLimit(6);}}/>
        <button type="button" aria-pressed={openOnly} onClick={()=>{setOpenOnly(!openOnly);setLimit(6);}}>
          Только открытые · {ongoing.length}
        </button>
      </div>}
      {matches.slice(0,limit).map(task=><LinkRow key={task.id} id={task.id} task={task} kind={kind} navigation={navigation}/>)}
      {!matches.length && !links.failed && <p className="py-3">Нет совпадений</p>}
      {matches.length>limit && <button type="button" className="w-full p-3 text-sm hover:bg-[var(--hover-1)]"
        onClick={()=>setLimit(limit+10)}>Показать ещё · осталось {matches.length-limit}</button>}
    </>}
  </div>;
}

export function TaskLinksPanel({ task, navigation, onCreate, onRefresh }: {
  task: TaskViewItem;
  navigation?: Navigation;
  onCreate?: (task: TaskViewItem) => void;
  onRefresh: () => Promise<void>;
}) {
  const parentId = parentIdOf(task);
  const children = useTaskLinks(task.id, tasksApi.getSubtasks);
  const related = useTaskLinks(task.id, tasksApi.getRelated);
  const [linking, setLinking] = useState(false);

  return (
    <section className="task-links">
      <div className="task-link-header">
        <h3><Link2 size={20} />Связи</h3>
        {onCreate && canCreateSubtask(task) && (
          <ActionButton type="button" onClick={() => onCreate(task)}>
            <Plus className="size-4" /> Создать подзадачу
          </ActionButton>
        )}
        <ActionButton type="button" aria-expanded={linking} onClick={() => setLinking(!linking)}>
          <Link2 className="size-4" /> {linking ? 'Отмена' : 'Связать'}
        </ActionButton>
      </div>
      {linking && <LinkTaskForm taskId={task.id} onLinked={() => {
        setLinking(false);
        related.reload();
        void onRefresh();
      }} />}
      {navigation?.error && <p role="alert" className="px-4 py-3 text-sm">{navigation.error}</p>}
      {parentId && <LinkRow id={parentId} task={task.parentSummary} navigation={navigation} kind="parent" />}
      <LinkGroup key={task.id+"children"} links={children} kind="child" navigation={navigation} />
      <LinkGroup key={task.id+"related"} links={related} kind="related" navigation={navigation} />
      {!parentId && !linking && [children, related].every(group => !group.loading && !group.failed && !group.total) && (
        <p className="mt-4 text-[var(--text-secondary)]">У этой задачи пока нет связей.</p>
      )}
    </section>
  );
}

export function EditorTaskLinks({ task, onRefresh }: { task: TaskViewItem; onRefresh: () => Promise<void> }) {
  const navigation = useTaskNavigation(task);
  const preview = navigation.current;
  if (!navigation.previous) return <TaskLinksPanel task={task} navigation={navigation} onRefresh={onRefresh} />;

  return (
    <section className="space-y-3 rounded-xl border border-[var(--border-color)] p-4 text-[var(--text-primary)]">
      <button type="button" className={action} onClick={navigation.back}>← Назад к связям</button>
      <p className="text-xs">#{preview.number} · {ST_LABEL[preview.status]}</p>
      <h3 className="font-semibold">{preview.title}</h3>
      {preview.description && <TicketDescriptionContent text={preview.description} className="text-sm" />}
    </section>
  );
}
