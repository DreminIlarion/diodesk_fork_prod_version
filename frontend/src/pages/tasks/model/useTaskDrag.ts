import { useCallback } from 'react';
import React from 'react';
import { moveRoute } from './moveRoute';
import type { TaskStatus } from '@/entities/types';
import type { useTaskBoardState } from './useTaskBoardState';
import type { useTaskTransitions } from './useTaskTransitions';
import type { useTaskQueries } from './useTaskQueries';
export function useTaskDrag({
  setDrag, setDragO, drag, toast, moveTo, visibleStatuses,
}: ReturnType<typeof useTaskBoardState> & ReturnType<typeof useTaskTransitions> & ReturnType<typeof useTaskQueries>) {

  const onDS = useCallback((id: string, from: TaskStatus) => setDrag({ id, from }), []);
  const onDE = useCallback(() => {
    setDrag(null);
    setDragO(null);
  }, []);

  const onDO = useCallback(
    (e: React.DragEvent, st: TaskStatus) => {
      if (!drag || !moveRoute(drag.from, st, visibleStatuses)) {
        e.dataTransfer.dropEffect = 'none';
        setDragO(null);
        return;
      }
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setDragO(st);
    },
    [drag, setDragO, visibleStatuses],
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

      if (!moveRoute(drag.from, to, visibleStatuses)) {
        toast({ title: 'Переход недоступен', variant: 'destructive' });
        setDrag(null);
        return;
      }

      const { id, from } = drag;
      setDrag(null);
      await moveTo(id, from, to);
    },
    [drag, moveTo, toast, visibleStatuses, setDrag, setDragO],
  );

  return { onDE, onDS, onDO, onDL, onDrop };
}
