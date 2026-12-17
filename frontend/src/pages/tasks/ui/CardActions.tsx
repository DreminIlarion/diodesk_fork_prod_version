import { useAuthStore } from '@/entities/session/model/authStore';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { ArrowRightLeft, Link2 } from 'lucide-react';
import { moveRoute } from '../model/moveRoute';
import { CM, ST_LABEL, COL_ORDER } from '../model/config';
import { parentIdOf } from '../lib/taskHierarchy';
import type { TCardProps } from '../model/types';

export function CardActions({task, onMove, visible}: Pick<TCardProps, 'task'|'onMove'|'visible'>) {
  const actor = useAuthStore(s=>s.user?.id || s.user?.user_id);
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="kc-move" title="Сменить статус"
        aria-label="Сменить статус" onClick={e => e.stopPropagation()}>
        <ArrowRightLeft size={14}/>Статус
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content data-menu="card" className="kc-menu" align="end" sideOffset={5} collisionPadding={10}
          onClick={e => e.stopPropagation()}>
          <Menu.Label>Переместить из «{ST_LABEL[task.status]}»</Menu.Label>
          {[true,false].map(shown => {
            const targets = COL_ORDER.filter(to => !(task.status==='to_review' && actor!==task.reviewer_id && ['done','to_fix','to_test'].includes(to)) && visible.includes(to) === shown && moveRoute(task.status,to,visible));
            if (!targets.length) return null;
            return <div key={String(shown)} role="group">
              {!shown && <Menu.Label className="p-2 text-sm text-[var(--text-secondary)]">Скрытые колонки</Menu.Label>}
              {targets.map(to => {
                const route = moveRoute(task.status,to,visible)!;
                return <Menu.Item key={to} onSelect={() => onMove(task.id,task.status,to)}>
                  <span className={'size-2 rounded-full ' + CM[to].dot} />{ST_LABEL[to]}
                  {route.length > 1 && <small className="ml-auto">{route.length} шага</small>}
                </Menu.Item>;
              })}
            </div>;
          })}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function CardLinks({task, onView}: Pick<TCardProps,'task'|'onView'>) {
  const parent = parentIdOf(task);
  const children = task.subtasks?.length ?? 0;
  const related = (task.relatedTasks ?? task.related_tasks)?.length ?? 0;
  if (!parent && !children && !related) return null;
  const links = [
    ...(task.parentSummary ? [task.parentSummary] : []),
    ...(task.childSummaries ?? []),
  ];
  const label = [parent && 'Есть родительская задача', children && 'Подзадач: '+children,
    related && 'Связанных: '+related].filter(Boolean).join(', ');
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="kc-links" aria-label={label} title={label} onClick={e => e.stopPropagation()}>
        {[parent && 'Есть родитель', children > 0 && 'Подзадач ' + children,
          related > 0 && 'Связей ' + related].filter(Boolean).join(' · ')}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content data-menu="card" className="kc-menu" align="start" sideOffset={5} collisionPadding={10}
          onClick={e => e.stopPropagation()}>
          {links.map(item => (
            <Menu.Item key={item.id} onSelect={() => onView(item)}>
              <span className="min-w-0">
                <small className="block text-[var(--text-secondary)]">
                  {item.id === parent ? 'Родительская задача' : 'Подзадача'} · {ST_LABEL[item.status]}
                </small>
                {item.title}
              </span>
            </Menu.Item>
          ))}
          <Menu.Item onSelect={() => onView(task)}><Link2 size={16}/>Все связи задачи</Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
