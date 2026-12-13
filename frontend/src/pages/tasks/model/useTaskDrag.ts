import { useCallback } from 'react';
import React from 'react';
import { tasksApi } from '@/entities/api/client';
import type { TaskStatus } from '@/entities/types';
import type { useTaskBoardState } from './useTaskBoardState';
import type { useTaskTransitions } from './useTaskTransitions';
import type { useTaskQueries } from './useTaskQueries';
import { TRANSITIONS, ST_LABEL } from './config';
import { apiErr } from '../lib/taskUtils';

export function useTaskDrag({
  setDrag, setDragO, drag, toast, moveTo, lastMove, undoingMove, setUndoingMove,
  setLastMove, fetchBoard, highlightMovedTask, revealTask
}: ReturnType<typeof useTaskBoardState> & ReturnType<typeof useTaskTransitions> & ReturnType<typeof useTaskQueries>) {

  const onDS = useCallback((id: string, from: TaskStatus) => setDrag({ id, from }), []);
  const onDE = useCallback(() => {
    setDrag(null);
    setDragO(null);
  }, []);

  const onDO = useCallback(
    (e: React.DragEvent, st: TaskStatus) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setDragO(st);
    },
    [],
  );

  const onDL = useCallback(() => setDragO(null), []);

  const onDrop = useCallback(
    async (e: React.DragEvent, to: TaskStatus) => {
      e.preventDefault();
      setDragO(null);

      if (!drag || drag.from === to) {
        setDrag(null);
        return;
      }

      if (!TRANSITIONS[drag.from].includes(to)) {
        toast({ title: 'Переход недоступен', variant: 'destructive' });
        setDrag(null);
        return;
      }

      const { id, from } = drag;
      setDrag(null);
      await moveTo(id, from, to);
    },
    [drag, moveTo, toast],
  );

  const undoLastMove = useCallback(async () => {
    if (!lastMove || undoingMove) return;
    const move = lastMove;
    setUndoingMove(true);

    try {
      await tasksApi.changeStatus(move.taskId, move.from);
      setLastMove(null);
      await fetchBoard(true);
      highlightMovedTask(move.taskId);
      setTimeout(() => {
        revealTask(move.taskId);
      }, 100);
      toast({
        title: 'Перенос отменён',
        description: `${move.number} возвращена в «${ST_LABEL[move.from]}»`,
      });
    } catch (e: any) {
      toast({
        title: 'Не удалось отменить перенос',
        description: apiErr(e),
        variant: 'destructive',
      });
    } finally {
      setUndoingMove(false);
    }
  }, [lastMove, undoingMove, fetchBoard, highlightMovedTask, revealTask, toast]);

  return {
    onDE, onDS, onDO, onDL, onDrop, undoLastMove,
  };
}
