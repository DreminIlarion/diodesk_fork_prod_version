import { useCallback, useEffect } from 'react';
import { tasksApi, usersApi } from '@/entities/api/client';
import type { TaskStatus, SimpleUser, CounterpartyCustomer } from '@/entities/types';
import type { useTaskBoardState } from './useTaskBoardState';
import { type TaskViewColumn } from './types';
import { COL_ORDER } from './config';
import { apiErr } from '../lib/taskUtils';

export function useTaskQueries({
  setUmap, mode, selP, selT, selA, setCols, setTotal, setLoading, setRefreshing, ctx,
  fpR, foR, selStage, toast, fpKey, fo, cols, setMoreCol
}: ReturnType<typeof useTaskBoardState>) {

  const loadUsersMap = useCallback(async () => {
    const m = new Map<string, SimpleUser | CounterpartyCustomer>();
    try {
      (await usersApi.directory()).items.forEach((u) => m.set(u.id, u));
    } catch {
      /* ignore */
    }
    setUmap(m);
  }, []);

  const fetchBoard = useCallback(
    async (silent = false) => {
      if ((mode === 'project' && !selP) || (mode === 'ticket' && !selT) || (mode === 'assignee' && !selA)) {
        setCols([]);
        setTotal(0);
        setLoading(false);
        setRefreshing(false);
        return;
      }
      silent ? setRefreshing(true) : setLoading(true);
      try {
        const d = await tasksApi.getKanban(ctx(), {
          size: 20,
          priorities: fpR.current.length ? fpR.current : undefined,
          overdue_only: foR.current || undefined,
          stage_ids: selStage ? [selStage] : undefined,
        });
        const mapped: TaskViewColumn[] = COL_ORDER.map((s) =>
          d.columns.find((c: TaskViewColumn) => c.status === s),
        ).filter((c): c is TaskViewColumn => !!c);
        setCols(mapped);
        setTotal(d.total_tasks ?? 0);
      } catch (e: any) {
        toast({ title: 'Ошибка', description: apiErr(e), variant: 'destructive' });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [ctx, toast, mode, selP, selT, selA, selStage],
  );

  useEffect(() => {
    loadUsersMap();
  }, [loadUsersMap]);

  useEffect(() => {
    fetchBoard();
  }, [fpKey, fo, fetchBoard]);

  const more = useCallback(
    async (st: TaskStatus) => {
      const c = cols.find((x) => x.status === st);
      if (!c?.tasks.has_next) return;
      setMoreCol(st);
      try {
        const d = await tasksApi.getKanban(ctx(), {
          page: c.tasks.page + 1,
          size: c.tasks.size,
          priorities: fpR.current.length ? fpR.current : undefined,
          overdue_only: foR.current || undefined,
          stage_ids: selStage ? [selStage] : undefined,
        });
        const nc = d.columns.find((x: TaskViewColumn) => x.status === st);
        if (nc) {
          setCols((prev) =>
            prev.map((x) =>
              x.status === st
                ? { ...x, tasks: { ...nc.tasks, items: [...x.tasks.items, ...nc.tasks.items] } }
                : x,
            ),
          );
        }
      } catch (e: any) {
        toast({ title: 'Ошибка', description: apiErr(e), variant: 'destructive' });
      } finally {
        setMoreCol(null);
      }
    },
        [cols, ctx, toast, selStage],
  );

  return {
    fetchBoard, more,
  };
}
