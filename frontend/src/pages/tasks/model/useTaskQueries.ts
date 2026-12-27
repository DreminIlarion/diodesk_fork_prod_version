import { staffDirectory } from '@/entities/api/directories';
import { useCallback, useEffect, useMemo } from 'react';
import { hashKey, useMutationState, useQuery } from '@tanstack/react-query';
import { useTaskPages } from '@/entities/task/useTaskPages';
import type { TaskStatus, SimpleUser, CounterpartyCustomer } from '@/entities/types';
import type { useTaskBoardState } from './useTaskBoardState';
import { columnsOf, moveCard, type BoardMove } from './boardCache';
import { apiErr } from '../lib/taskUtils';

export function useTaskQueries({
  viewMode, mode, selP, selT, selA, ctx, selStage, toast, fp, fo, setMoreCol,
}: ReturnType<typeof useTaskBoardState>) {
  const enabled = !((mode === 'project' && !selP) || (mode === 'ticket' && !selT)
    || (mode === 'assignee' && !selA));
  const context = ctx();
  const filters = {
    size: 20,
    priorities: fp.length ? [...fp].sort() : undefined,
    overdue_only: fo || undefined,
    stage_ids: selStage ? [selStage] : undefined,
  };
  const boardKey = ['tasks', 'board', context, filters] as const;
  const moves = useMutationState({
    filters: { mutationKey: ['tasks', 'move'], status: 'pending' },
    select: mutation => mutation.state.variables as BoardMove,
  });
  const moving = moves.find(move => hashKey(move.boardKey) === hashKey(boardKey));
  const users = useQuery({
    ...staffDirectory,
  });
  const umap = useMemo(() => new Map<string, SimpleUser | CounterpartyCustomer>(
    users.data?.items.map(user => [user.id, user]),
  ), [users.data]);

  const board = useTaskPages(context, filters, enabled, viewMode === 'analytics' || viewMode === 'list', !!moving);
  const cols = useMemo(() => {
    const columns = enabled ? columnsOf(board.data) : [];
    return moving ? moveCard(columns, moving.task, moving.to) : columns;
  }, [enabled, board.data, moving]);

  useEffect(() => {
    if (board.error) toast({ title: 'Ошибка', description: apiErr(board.error), variant: 'destructive' });
  }, [board.error, toast]);

  const { fetchNextPage, isFetching } = board;
  const more = useCallback(async (status: TaskStatus) => {
    if (moving || isFetching || !cols.find(c => c.status === status)?.tasks.has_next) return;
    setMoreCol(status);
    try { await fetchNextPage(); }
    finally { setMoreCol(null); }
  }, [cols, moving, isFetching, fetchNextPage, setMoreCol]);

  return {
    analyticsLoading: board.isPending || (board.hasNextPage && !board.isError),
    boardError: board.error ? String(apiErr(board.error)) : null,
    boardKey, cols, umap, more, loading: enabled && board.isPending,
    total: enabled ? board.data?.pages[0]?.total_tasks ?? 0 : 0,
    refreshing: board.isRefetching || !!moving,
    fetchBoard: () => { if (enabled && !moving) void board.refetch(); },
  };
}
