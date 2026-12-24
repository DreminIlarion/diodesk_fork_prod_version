import { TaskTime } from './TaskTime';
import { useAuthStore } from '@/entities/session/model/authStore';
import { memo } from 'react';
import { UserRound, Plus } from 'lucide-react';
import { TaskOrigin } from './TaskOrigin';
import { CardActions, CardLinks } from './CardActions';
import './taskCard.css';
import { canCreateSubtask, parentIdOf } from '../lib/taskHierarchy';
import { overdue, fmtTaskDue } from '../lib/taskUtils';
import type { TCardProps } from '../model/types';
import { Ava, PriBadge } from './TaskBadges';


export const TCard = memo(function TCard({
  task: t, visible, umap, dragging, highlighted, onDS, onDE, onView, onMove, onCreateSubtask,
}: TCardProps) {
  const actor = useAuthStore(s=>s.user?.id || s.user?.user_id);
  const reviewer = t.reviewer_id ? umap.get(t.reviewer_id) : null;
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
        event.dataTransfer.setData('application/x-task-id', t.id);
        event.dataTransfer.effectAllowed = 'move';
        onDS(t.id, t.status);
      }}
      onDragEnd={onDE}
      onClick={() => onView(t)}
      className="kanban-task"
      data-priority={t.priority}
      data-moving={dragging}
      data-moved={highlighted}
    >
      <div className="kc-head">
        <span className="kc-number" title={'#' + t.number} aria-label={'#' + t.number}>
          {highlighted ? 'Перенесено' : '#' + t.number}
        </span>
        {canCreateSubtask(t) && <button type="button" className="kc-move" title="Создать подзадачу" aria-label="Создать подзадачу"
          onClick={e => { e.stopPropagation(); onCreateSubtask(t); }}><Plus size={15}/>Подзадача</button>}
      </div>
      <h4 title={t.title}>{t.title}</h4>
      {t.status==='to_review' && <div className="rounded-lg bg-[var(--status-agreement-bg)] px-2 py-1 text-sm">
        {actor && t.reviewer_id===actor ? <strong>Ждёт вашей проверки</strong> :
          'Проверяет · '+(reviewer?.full_name || reviewer?.username || 'Сотрудник')}
      </div>}
      <TaskOrigin task={t}/>
      <div className="kc-meta">
        <PriBadge p={t.priority}/>
        {(t.status === 'in_progress' || Number(t.actual_hours)>0) && <span title="Учтено за прошлые сессии и текущий таймер"><TaskTime task={t}/></span>}
        {t.story_points != null && <span title="Сложность">{t.story_points} SP</span>}
        {t.due_date && (
          <span className="kc-due" data-late={overdueTask} title={due + ' · ' + t.due_date}>
            {overdueTask ? 'Просрочено ' : due === 'Завершена с опозданием' ? '' : 'Срок · '}{due.replace(' дн. просрочено', ' дн.').replace('Завершена с опозданием','Опоздание')}
          </span>
        )}
      </div>
      {(parentIdOf(t) || !!t.subtasks?.length || !!(t.relatedTasks ?? t.related_tasks)?.length) && (
        <CardLinks task={t} onView={onView}/>
      )}
      <div className="kc-foot">
        <div className="kc-person" aria-label={name || 'Без исполнителя'} title={name || 'Без исполнителя'}>
          {assignee ? <Ava name={name} url={assignee.avatar_url} sz="xs"/> : <UserRound size={15}/>}
          <span>{name || 'Не назначен'}</span>
        </div>
        <CardActions task={t} onMove={onMove} visible={visible}/>
      </div>
    </div>
  );
});
