import { hashKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { moveCard, type BoardData, type BoardMove } from './boardCache';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useRef, useState } from 'react';
import { tasksApi } from '@/entities/api/client';
import type { TaskStatus } from '@/entities/types';
import type { useTaskBoardState } from './useTaskBoardState';
import type { useTaskQueries } from './useTaskQueries';
import type { TaskViewItem } from './types';
import { ST_LABEL } from './config';
import { moveRoute, needsAssignee, returnRoute } from './moveRoute';
import { apiErr } from '../lib/taskUtils';

export type MoveIntent = {
  task: TaskViewItem;
  steps: TaskStatus[];
  undo: boolean;
};
export type MoveFields = { assignee: string; reviewer: string; hours: number | null };

export function useTaskTransitions({
  cols, showUndoMove, highlightMovedTask, toast, boardKey, revealTask,
  visibleStatuses, lastMove, setLastMove, pauseUndoTimer, resumeUndoTimer,
}: ReturnType<typeof useTaskBoardState> & ReturnType<typeof useTaskQueries>) {
  const [intent, setIntent] = useState<MoveIntent | null>(null);
  const [step, setStep] = useState<TaskStatus | null>(null);
  const [undoingMove, setUndoingMove] = useState(false);
  const busy = useRef(false);
  const client = useQueryClient();
  const boards = { queryKey: ['tasks', 'board'] };
  const move = useMutation({
    mutationKey: ['tasks', 'move'],
    mutationFn: (change: BoardMove) => change.run(),
    onMutate: change => client.cancelQueries({ queryKey: change.boardKey }),
    onSuccess: async (updated, change) => {
      const data = client.getQueryData<BoardData>(change.boardKey);
      const first = data?.pages[0];
      const destination = first?.columns.find(c => c.status === updated.status);
      // Only patch a complete page when the task still belongs to the same selection.
      const local = data && first && data.pages.length === 1 && destination &&
        destination.tasks.total_items < destination.tasks.size &&
        first.columns.every(c => !c.tasks.has_next) &&
        first.columns.some(c => c.tasks.items.some(t => t.id === updated.id)) &&
        updated.assignee_id === change.task.assignee_id && updated.status === change.to &&
        updated.priority === change.task.priority &&
        (updated.project_id ?? null) === (change.task.project_id ?? null) &&
        (updated.ticket_id ?? null) === (change.task.ticket_id ?? null) &&
        (updated.stage_id ?? null) === (change.task.stage_id ?? null) &&
        !boardKey[3].overdue_only;
      if (local) {
        client.setQueryData(change.boardKey, {
          ...data, pages: [{ ...first, columns: moveCard(first.columns, { ...change.task, ...updated }, updated.status) }],
        });
      }
      await client.invalidateQueries({
        ...boards, predicate: q => !local || q.queryHash !== hashKey(change.boardKey),
      });
    },
    onError: () => client.invalidateQueries(boards),
  });

  function moveTo(id: string, from: TaskStatus, to: TaskStatus) {
    if (busy.current || intent || client.isMutating({ mutationKey: ['tasks', 'move'] })) return;
    const task = cols.find(c => c.status === from)?.tasks.items.find(t => t.id === id);
    if (task && from === 'to_review' && ['done','to_fix','to_test'].includes(to) &&
        task.reviewer_id !== useAuthStore.getState().user?.id) {
      toast({ title: 'Решение принимает назначенный проверяющий' });
      return;
    }
    const steps = moveRoute(from, to, visibleStatuses);
    if (task && steps) setIntent({task, steps, undo:false});
  }

  async function submitMove({assignee, reviewer, hours}: MoveFields) {
    if (!intent || busy.current) return;
    const { task, steps, undo } = intent;
    const to = steps[steps.length - 1];
    const id = task.id;
    busy.current = true;
    setStep(steps[0]);
    setLastMove(null);
    try {
      if (steps.length === 1) setIntent(null);
      await move.mutateAsync({
        task, to, boardKey,
        run: async () => {
          const current = await tasksApi.getById(id);
          let updated = current;
          if (current.status !== task.status || current.assignee_id !== task.assignee_id) {
            throw new Error('Статус или исполнитель изменился. Проверьте задачу на доске.');
          }
          if (current.status !== 'cancelled' && !current.assignee_id && needsAssignee(task.status, steps)) {
            if (!assignee) throw new Error('Нужен исполнитель');
            updated = await tasksApi.assign(id, { assignee_id: assignee });
          }
          for (const target of steps) {
            setStep(target);
            if (target === 'to_review') {
              updated = await tasksApi.requestReview(id, { reviewer_id: reviewer });
            } else {
              if (target === 'done' && hours !== null) await tasksApi.update(id, { actual_hours: hours });
              if (current.status==='to_review' && target===steps[0] &&
                  (target==='done' || target==='to_fix' || target==='to_test')) {
                updated = await tasksApi.review(id,{decision:target});
              } else {
                updated = await tasksApi.changeStatus(id, target);
              }
              if (task.status === 'cancelled' && target === 'todo' && steps.includes('in_progress')) {
                updated = await tasksApi.assign(id, { assignee_id: assignee });
              }
            }
          }
          return updated;
        },
      });
      if (undo) toast({ title: 'Статус возвращён', description: task.number + ' · ' + ST_LABEL[to] });
      else showUndoMove({ taskId:id, number:task.number, title:task.title, from:task.status, to });
      highlightMovedTask(id);
    } catch (error) {
      // A sequence of requests can stop between steps. Never assume a rollback.
      const current = await tasksApi.getById(id).catch(() => null);
      const status = current ? 'Сейчас «' + ST_LABEL[current.status] + '». ' : '';
      toast({ title: 'Не удалось завершить перенос', description: status + apiErr(error), variant:'destructive' });
      if (current && current.status !== task.status && !undo && steps.includes(current.status) && current.status !== to) {
        showUndoMove({taskId:id, number:task.number, title:task.title, from:task.status, to:current.status});
      }
    } finally {
      setStep(null);
      setIntent(null);
      busy.current = false;
      revealTask(id);
    }
  }

  async function undoLastMove() {
    if (busy.current || !lastMove || intent) return;
    const {taskId, from, to} = lastMove;
    busy.current = true;
    pauseUndoTimer();
    setUndoingMove(true);
    try {
      const steps = returnRoute(to, from);
      if (!steps) throw new Error('Прямой возврат недоступен. Откройте задачу для выбора статуса.');
      const task = cols.find(c => c.status === to)?.tasks.items.find(t => t.id === taskId)
        ?? await tasksApi.getById(taskId);
      const checkStatus = (actual: TaskStatus) => {
        if (actual !== to) {
          setLastMove(null);
          throw new Error('Статус уже изменился. Проверьте задачу на доске.');
        }
      };
      if (task.status !== to) {
        void client.invalidateQueries(boards);
        checkStatus(task.status);
      }
      if (steps.length > 1 || from === 'to_review' || from === 'done' ||
          (!task.assignee_id && needsAssignee(to, steps)) || from === 'cancelled' || from === 'backlog') {
        // submitMove checks server state after confirmation.
        setIntent({task, steps, undo:true});
        return;
      }
      await move.mutateAsync({
        task, to: from, boardKey,
        run: async () => {
          const current = await tasksApi.getById(taskId);
          checkStatus(current.status);
          if (current.assignee_id !== task.assignee_id) throw new Error('Исполнитель уже изменился.');
          return tasksApi.changeStatus(taskId, from);
        },
      });
      setLastMove(null);
      toast({title:'Статус возвращён', description:task.number + ' · ' + ST_LABEL[from]});
      highlightMovedTask(taskId);
      revealTask(taskId);
    } catch (error) {
      toast({title:'Не удалось вернуть статус', description:apiErr(error), variant:'destructive'});
      resumeUndoTimer();
    } finally {
      busy.current = false;
      setUndoingMove(false);
    }
  }

  function cancelMove() {
    if (busy.current) return;
    if (intent?.undo) resumeUndoTimer();
    setIntent(null);
  }
  return { moveTo, intent, step, submitMove, cancelMove, undoLastMove, undoingMove };
}
