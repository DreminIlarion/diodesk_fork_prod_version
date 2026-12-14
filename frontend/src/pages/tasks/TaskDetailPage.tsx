import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { TaskPageFrame } from './ui/TaskPageFrame';
import { useToast } from '@/shared/ui/use-toast';
import { apiErr } from './lib/taskUtils';
import { useTaskPage } from './model/useTaskPage';
import { assignAndMove, finishTask } from './model/taskActions';
import type { AssignIntent, CompleteIntent } from './model/types';
import { TaskDetail } from './ui/TaskDetail';
import { AssignModal } from './ui/AssignModal';
import { CompleteModal } from './ui/CompleteModal';

export default function TaskDetailPage() {
  const { taskId } = useParams();
  return <TaskScreen key={taskId} id={taskId!} />;
}

function TaskScreen({ id }: { id: string }) {
  const { task, error, umap, refresh } = useTaskPage(id);
  const [assign, setAssign] = useState<AssignIntent | null>(null);
  const [complete, setComplete] = useState<CompleteIntent | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { state } = useLocation();
  const board = { pathname: '/tasks', search: state?.boardSearch || '' };
  const returnState = { restoreBoardKey: state?.boardKey };

  async function submit(action: () => Promise<void>, title: string) {
    setBusy(true);
    try {
      await action();
      setAssign(null);
      setComplete(null);
      toast({ title });
      await refresh();
    } catch (e) {
      toast({ title: 'Ошибка', description: apiErr(e), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <TaskPageFrame detail boardSearch={board.search} boardKey={state?.boardKey} number={task?.number}
      error={error} loading={!task} onRetry={refresh}>
      {task && (
        <>
          <TaskDetail
            task={task} umap={umap} onRefresh={refresh}
            onArchived={() => navigate(board, { replace: true, state: returnState })}
            onEdit={() => navigate(`/tasks/${id}/edit`, { state: { ...state, origin: 'detail' } })}
            onNeedCreateSubtask={() => navigate(`/tasks/new?parent_id=${id}`, { state: { ...state, origin: 'detail' } })}
            onNeedAssign={(task, targetStatus) => setAssign({ task, targetStatus })}
            onNeedComplete={(task, mode) => setComplete({ task, mode })}
          />
          {assign && (
            <AssignModal {...assign} umap={umap} loading={busy} onClose={() => !busy && setAssign(null)}
              onOk={userId => submit(() => assignAndMove(assign, userId), 'Исполнитель назначен')} />
          )}
          {complete && (
            <CompleteModal task={task} loading={busy} onClose={() => !busy && setComplete(null)}
              onOk={hours => submit(() => finishTask(complete, hours), 'Задача выполнена')} />
          )}
        </>
      )}
    </TaskPageFrame>
  );
}
