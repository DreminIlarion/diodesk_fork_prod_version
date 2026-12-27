import { canCreateSubtask } from './lib/taskHierarchy';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { TaskKanbanContext } from '@/entities/types';
import { useTaskPage } from './model/useTaskPage';
import { TaskPageFrame } from './ui/TaskPageFrame';
import { TaskEditor } from './ui/TaskEditor';

export default function TaskEditorPage() {
  const { taskId } = useParams();
  const { search } = useLocation();
  return <EditorScreen key={taskId ?? search} taskId={taskId} />;
}

function EditorScreen({ taskId }: { taskId?: string }) {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const sourceId = taskId || params.get('parent_id') || undefined;
  const { task, error, refresh } = useTaskPage(sourceId, false);
  const ticketId = task?.ticket_id || params.get('ticket_id');
  const projectId = task?.project_id || params.get('project_id');
  const context: TaskKanbanContext = ticketId
    ? { type: 'ticket', ticket_id: ticketId }
    : projectId ? { type: 'project', project_id: projectId } : { type: 'my' };

  const filters = new URLSearchParams(params);
  filters.delete('parent_id');
  filters.delete('status');
  const boardSearch = state?.boardSearch ?? filters.toString();
  const boardState = { boardSearch, boardKey: state?.boardKey };

  function showTask(id: string) {
    navigate(`/tasks/${encodeURIComponent(id)}`, { replace: true, state: boardState });
  }

  function cancel() {
    if (state?.origin) {
      navigate(-1);
    } else if (sourceId && state?.origin !== 'board') {
      showTask(sourceId);
    } else {
      navigate({ pathname: '/tasks', search: boardSearch }, {
        replace: true, state: { restoreBoardKey: state?.boardKey },
      });
    }
  }

  return (
    <TaskPageFrame {...boardState} number={task?.number} error={error} loading={!!sourceId && !task} onRetry={refresh}
      backAction={state?.origin==='task-list'?{label:'К списку задач',onClick:cancel}:state?.origin==='board-gantt'?{label:'К диаграмме',onClick:cancel}:state?.origin === 'stage' ? {label:'К этапам проекта',onClick:cancel} : state?.origin === 'ticket' ? { label: 'Заявки', onClick: cancel } : undefined}>
      {!taskId && task && !canCreateSubtask(task) ? (
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <h1 className="text-xl font-semibold">Нельзя добавить подзадачу</h1>
          <p>Родительская задача «{task.title}» {task.status === 'done' ? 'выполнена' : 'отменена'}.</p>
          <ActionButton onClick={cancel}>Вернуться</ActionButton>
        </section>
      ) : <TaskEditor
        mode={taskId ? 'edit' : 'create'}
        task={taskId ? task : null}
        parentTask={taskId ? null : task}
        context={context}
        ticketLabel={state?.ticketLabel}
        initialStageId={params.get('stage_id') ?? undefined}
        initSt={params.get('status') === 'todo' ? 'todo' : 'backlog'}
        onRefresh={refresh}
        onCancel={cancel}
        onSaved={showTask}
      />}
    </TaskPageFrame>
  );
}
