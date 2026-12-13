import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { ArrowUpLeft, ChevronRight, CornerDownRight, Link2, Loader2, Plus } from 'lucide-react';
import { tasksApi } from '@/entities/api/client';
import type { TaskBrief } from '@/entities/types';
import { parentIdOf } from '../lib/taskHierarchy';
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
  const className = "group flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-[var(--hover-2)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--text-secondary)]";
  const content = (
    <>
      <Icon aria-hidden className="size-4 shrink-0 text-[var(--text-secondary)]" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs text-[var(--text-secondary)]">
          {kind === 'parent' && 'Родительская задача'}{kind === 'parent' && task && ' · '}
          {task && <span className="font-mono">#{task.number}</span>}
        </span>
        <span className="block break-words text-sm font-medium">{task?.title || 'Открыть задачу'}</span>
      </span>
      {task && (
        <span className="inline-flex max-w-[38%] items-center gap-1.5 text-xs text-[var(--text-primary)]/80">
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
    <Link className={className} to={`/tasks/${encodeURIComponent(id)}`} state={state}>{content}</Link>
  );
}

function LinkGroup({ links, kind, navigation }: {
  links: ReturnType<typeof useTaskLinks>;
  kind: 'child' | 'related';
  navigation?: Navigation;
}) {
  if (!links.loading && !links.failed && !links.items.length) return null;
  return (
    <div className="divide-y divide-[var(--border-color)]">
      <div className="flex items-center gap-2 px-2 pt-4 pb-1.5 text-xs font-semibold text-[var(--text-secondary)]">
        {kind === 'child' ? 'Подзадачи' : 'Связанные задачи'}
        {links.loading ? <Loader2 className="size-3 animate-spin" /> : !links.failed && <span>{links.total}</span>}
      </div>
      {links.items.map(task => <LinkRow key={task.id} id={task.id} task={task} kind={kind} navigation={navigation} />)}
      {links.failed ? (
        <button type="button" onClick={links.retry} className="w-full p-3 text-sm">Ошибка загрузки · Повторить</button>
      ) : links.hasNext && !links.loading && (
        <button type="button" onClick={links.more} className="w-full p-3 text-sm hover:bg-[var(--hover-1)]">
          Показать ещё · {links.total - links.items.length}
        </button>
      )}
    </div>
  );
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
    <section className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 pb-3 text-[var(--text-primary)] md:px-6">
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-color)] py-3">
        <h3 className="mr-auto text-lg font-bold">
          Связи
        </h3>
        {onCreate && (
          <button type="button" className={action} onClick={() => onCreate(task)}>
            <Plus className="size-4" /> Создать подзадачу
          </button>
        )}
        <button type="button" className={action} aria-expanded={linking} onClick={() => setLinking(!linking)}>
          <Link2 className="size-4" /> {linking ? 'Отмена' : 'Связать'}
        </button>
      </div>
      {linking && <LinkTaskForm taskId={task.id} onLinked={() => {
        setLinking(false);
        related.reload();
        void onRefresh();
      }} />}
      {navigation?.error && <p role="alert" className="px-4 py-3 text-sm">{navigation.error}</p>}
      {parentId && <LinkRow id={parentId} task={task.parentSummary} navigation={navigation} kind="parent" />}
      <LinkGroup links={children} kind="child" navigation={navigation} />
      <LinkGroup links={related} kind="related" navigation={navigation} />
      {!parentId && !linking && [children, related].every(group => !group.loading && !group.failed && !group.total) && (
        <p className="px-4 py-3 text-sm text-[var(--text-primary)]/60">У этой задачи пока нет связей.</p>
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
