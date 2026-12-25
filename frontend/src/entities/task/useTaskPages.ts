import { useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { tasksApi } from '@/entities/api/client';
import type { TaskKanbanContext, TaskKanbanFilters } from '@/entities/types';

// Lists load more on demand. Reports finish the same query before showing totals.
export function useTaskPages(context: TaskKanbanContext, filters: TaskKanbanFilters,
  enabled: boolean, complete: boolean, moving = false) {
  const boardKey = ['tasks','board',context,filters] as const;
  const board = useInfiniteQuery({
    queryKey: boardKey, enabled, initialPageParam: 1,
    queryFn: ({signal,pageParam}) => tasksApi.getKanban(context,{...filters,page:pageParam},signal),
    getNextPageParam: (last,pages) => last.columns.some(c=>c.tasks.has_next) ? pages.length+1 : undefined,
    refetchInterval: moving ? false : 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: !moving,
  });
  const {hasNextPage, fetchNextPage, isFetching, isError} = board;
  useEffect(()=>{
    if (enabled && complete && hasNextPage && !moving && !isFetching && !isError) void fetchNextPage();
  },[enabled,complete,hasNextPage,moving,isFetching,isError,fetchNextPage,board.data?.pages.length]);
  return board;
}
