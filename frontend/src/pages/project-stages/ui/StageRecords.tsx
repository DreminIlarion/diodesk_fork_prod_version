import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ListChecks, Loader2, Plus, Ticket } from 'lucide-react';
import { tasksApi, ticketsApi } from '@/entities/api/client';
import type { TaskStatus } from '@/entities/types';
import { ActionLink } from '@/shared/ui/ActionButton';
import { collectPages } from '@/shared/lib/pagination';
import { ST_LABEL } from '../model/config';
import { useAuthStore } from '@/entities/session/model/authStore';


type Entry = { id: string; number: string; title: string; status: string };
const ticketLabels: Record<string, string> = {
  new: 'Новая', pending_approval: 'На согласовании', open: 'Открыта', in_progress: 'В работе',
  paused: 'На паузе', waiting: 'Ожидает ответа', resolved: 'Решена', closed: 'Закрыта', reopened: 'Переоткрыта',
  rejected: 'Отклонена', canceled: 'Отменена', cancelled: 'Отменена',
};

function useRecords(projectId: string, stageId: string, tasks: boolean, enabled = true) {
  const [items, setItems] = useState<Entry[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let stale = false;
    setState('loading');
    collectPages<Entry>(async (page, size) => {
      if (!tasks) return ticketsApi.getAll(page, size, { stage_ids: [stageId] });
      const { columns } = await tasksApi.getKanban({ type: 'project', project_id: projectId }, { page, size, stage_ids: [stageId] });
      return { items: columns.flatMap(c => c.tasks.items), has_next: columns.some(c => c.tasks.has_next) };
    }).then(data => {
      if (stale) return;
      setItems(data.items);
      setState('ready');
    }).catch(() => { if (!stale) setState('error'); });
    return () => { stale = true; };
  }, [projectId, stageId, tasks, retry, enabled]);
  return { items, state, reload: () => setRetry(n => n + 1) };
}

export function StageRecords({ projectId, stageId }: { projectId: string; stageId: string }) {
  const [showTasks, setTasks] = useState(true);
  const { user } = useAuthStore();
  const allowed = canViewTasks(user);
  const tasks = allowed && showTasks;
  const isSupport = (user?.roles ?? []).some((role) =>
    ['support_manager', 'support_agent'].includes(role),
  );
  const taskData = useRecords(projectId, stageId, true, allowed);
  const ticketData = useRecords(projectId, stageId, false);
  const { items, state, reload } = tasks ? taskData : ticketData;
  const done = taskData.items.filter(item => item.status === 'done').length;
  return <section className="st-panel st-links">
    <div className="st-between">
      <div className="st-views st-record-tabs">
        {allowed && <button aria-pressed={tasks} onClick={() => setTasks(true)}><ListChecks size={18} />Задачи
          {taskData.state === 'ready' && <b>{taskData.items.length}</b>}</button>}
        <button aria-pressed={!tasks} onClick={() => setTasks(false)}><Ticket size={18} />Заявки
          {ticketData.state === 'ready' && <b>{ticketData.items.length}</b>}</button>
      </div>
      {!(tasks && isSupport) && (
        <ActionLink to={'/' + (tasks ? 'tasks' : 'tickets') + '/new?project_id=' + projectId + '&stage_id=' + stageId}
          state={tasks ? { origin: 'stage' } : { ticketOrigin: true }}>
          <Plus size={17} />{tasks ? 'Создать задачу' : 'Создать заявку'}
        </ActionLink>
      )}
    </div>
    <div className="st-body">
      {state === 'loading' ? <Loader2 className="animate-spin" aria-label="Загрузка" /> :
        state === 'error' ? <p role="alert">Не удалось загрузить список. <button className="underline" onClick={reload}>Повторить</button></p> :
          !items.length ? <p>{tasks ? 'К этапу пока не привязаны задачи.' : 'К этапу пока не привязаны заявки.'}</p> : <>
            {tasks && <div className="st-progress"><progress value={done} max={items.length} />Выполнено {done} из {items.length}</div>}
            {items.map(item => <Link key={item.id} className="st-record" state={{ fromStage: true }}
              to={tasks ? '/tasks/' + item.id : '/tickets/' + item.number}>
              <div><strong>{item.title}</strong><small>#{item.number}</small></div>
              <span data-state={item.status}>{(tasks ? ST_LABEL[item.status as TaskStatus] : ticketLabels[item.status]) ?? item.status}</span>
              <ArrowUpRight size={17} />
            </Link>)}
          </>}
    </div>

  </section>;
}
