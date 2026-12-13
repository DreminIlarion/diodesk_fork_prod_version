import { useCallback } from 'react';
import { tasksApi } from '@/entities/api/client';
import type { TaskStatus } from '@/entities/types';
import type { useTaskBoardState } from './useTaskBoardState';
import type { useTaskQueries } from './useTaskQueries';
import { ST_LABEL } from './config';
import { apiErr } from '../lib/taskUtils';
import { finishTask, assignAndMove } from './taskActions';
import { statusErr } from '../lib/helpers';

export function useTaskTransitions({
  cols, setAssignIntent, setReviewIntent, setCompleteIntent, setConfirmIntent,
  assignIntent, setAssignLd, showUndoMove, highlightMovedTask, toast, fetchBoard,
  revealTask, reviewIntent, setReviewLd, confirmIntent, setConfirmLd, completeIntent,
  setCompleteLd
}: ReturnType<typeof useTaskBoardState> & ReturnType<typeof useTaskQueries>) {

  const moveTo = useCallback(
    async (id: string, from: TaskStatus, to: TaskStatus) => {
      const src = cols.find((c) => c.status === from);
      const task = src?.tasks.items.find((x) => x.id === id);
      if (!task) return;

      // 1. Нужен исполнитель
      if (to === 'todo' && from === 'backlog' && !task.assignee_id) {
        setAssignIntent({ task, targetStatus: 'todo' });
        return;
      }
      if (to === 'in_progress' && !task.assignee_id) {
        setAssignIntent({ task, targetStatus: 'in_progress' });
        return;
      }

      // 2. Отправка на ревью — выбор ревьювера
      if (to === 'to_review') {
        setReviewIntent({ task, from });
        return;
      }

      // 3. Выполнено — факт. часы
      if (to === 'done') {
        setCompleteIntent({ task, mode: 'status_done' });
        return;
      }

      // 4. Остальные — подтверждение
      setConfirmIntent({ task, from, to });
    },
    [cols],
  );

  const handleAssignAndMove = useCallback(
    async (aid: string) => {
      if (!assignIntent) return;
      setAssignLd(true);
      const move = assignIntent;
      try {
        await assignAndMove(move, aid);
        showUndoMove({
          taskId: move.task.id,
          number: move.task.number,
          title: move.task.title,
          from: move.task.status,
          to: move.targetStatus,
        });
        highlightMovedTask(move.task.id);
        toast({ title: `Задача переведена в «${ST_LABEL[move.targetStatus]}»` });
        setAssignIntent(null);
        await fetchBoard(true);
        setTimeout(() => revealTask(move.task.id), 100);
      } catch (e: any) {
        toast({ title: 'Ошибка', description: apiErr(e), variant: 'destructive' });
      } finally {
        setAssignLd(false);
      }
    },
    [assignIntent, fetchBoard, toast, showUndoMove, highlightMovedTask, revealTask],
  );


  const handleReviewAndMove = useCallback(
    async (reviewerId: string) => {
      if (!reviewIntent) return;
      setReviewLd(true);
      const move = reviewIntent;
      try {
        await tasksApi.requestReview(move.task.id, { reviewer_id: reviewerId });
        showUndoMove({
          taskId: move.task.id,
          number: move.task.number,
          title: move.task.title,
          from: move.from,
          to: 'to_review',
        });
        highlightMovedTask(move.task.id);
        toast({ title: 'Задача отправлена на ревью' });
        setReviewIntent(null);
        await fetchBoard(true);
        setTimeout(() => revealTask(move.task.id), 100);
      } catch (e: any) {
        toast({ title: 'Ошибка', description: apiErr(e), variant: 'destructive' });
      } finally {
        setReviewLd(false);
      }
    },
    [reviewIntent, fetchBoard, toast, showUndoMove, highlightMovedTask, revealTask],
  );

  const handleConfirmMove = useCallback(
    async () => {
      if (!confirmIntent) return;
      setConfirmLd(true);
      const move = confirmIntent;
      try {
        await tasksApi.changeStatus(move.task.id, move.to);
        showUndoMove({
          taskId: move.task.id,
          number: move.task.number,
          title: move.task.title,
          from: move.from,
          to: move.to,
        });
        highlightMovedTask(move.task.id);
        toast({
          title: `Задача перемещена в «${ST_LABEL[move.to]}»`,
          description: `${move.task.number} — ${move.task.title}`,
        });
        setConfirmIntent(null);
        await fetchBoard(true);
        setTimeout(() => revealTask(move.task.id), 100);
      } catch (e: any) {
        const message = statusErr(e, move.task, move.to);
        toast({ title: message.title, description: message.description, variant: 'destructive' });
      } finally {
        setConfirmLd(false);
      }
    },
    [confirmIntent, fetchBoard, toast, showUndoMove, highlightMovedTask, revealTask],
  );

  const handleComplete = useCallback(
    async (actualHours: number) => {
      if (!completeIntent) return;
      setCompleteLd(true);
      const move = completeIntent;
      try {
        await finishTask(move, actualHours);
        toast({ title: move.mode === 'review_done' ? 'Задача принята' : 'Задача выполнена' });
        showUndoMove({
          taskId: move.task.id,
          number: move.task.number,
          title: move.task.title,
          from: move.task.status,
          to: 'done',
        });
        highlightMovedTask(move.task.id);
        setCompleteIntent(null);
        await fetchBoard(true);
        setTimeout(() => revealTask(move.task.id), 100);
      } catch (e: any) {
        toast({ title: 'Ошибка', description: apiErr(e), variant: 'destructive' });
      } finally {
        setCompleteLd(false);
      }
    },
    [completeIntent, fetchBoard, toast, showUndoMove, highlightMovedTask, revealTask],
  );

  return {
    moveTo, handleAssignAndMove, handleComplete, handleReviewAndMove, handleConfirmMove,
  };
}
