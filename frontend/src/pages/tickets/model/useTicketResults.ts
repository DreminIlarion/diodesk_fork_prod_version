import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { adjustCounts, usePendingStatuses } from '@/entities/ticket/queries';
import { useEffect, useCallback, useRef, useState } from 'react';
import { ticketsApi } from '@/entities/api/client';
import type { useTicketFilters } from './useTicketFilters';
import { STATUS_MAP, PRIORITY_MAP, getStatusColor, getPriorityColor, getTypeColor } from '@/entities/ticket/presentation';
import { type DropdownOption } from './types';

export function useTicketResults({
  debouncedSearch, statusFilter, priorityFilter, typeFilter, showCounterpartyFilter,
  counterpartyFilter, projectFilter, showAssigneeFilter, assigneeFilter,
  showReporterFilter, reporterFilter, dateFrom, dateTo, stageFilter, page, viewMode,
  setPage, setStatusFilter, setPriorityFilter, setTypeFilter,
  setCounterpartyFilter, setProjectFilter, setStageFilter, setProjectStages,
  setAssigneeFilter, setReporterFilter, setSearch, setDebouncedSearch, setDateFrom,
  setDateTo, setFixedBoardScrollbarStyle,
  syncBoardScrollbarMetrics, boardScrollRef, boardInnerRef, counterparties, projects,
  projectStages, users
}: ReturnType<typeof useTicketFilters>) {

  /* ── Сборка параметров фильтрации ── */
  const buildFilters = useCallback(() => ({
    query: debouncedSearch || undefined,
    status: statusFilter.length > 0 ? statusFilter : undefined,
    priority: priorityFilter || undefined,
    ticket_type: typeFilter || undefined,
    counterparty_id: showCounterpartyFilter && counterpartyFilter ? counterpartyFilter : undefined,
    project_ids: projectFilter.length > 0 ? projectFilter : undefined,
    assignee_id: showAssigneeFilter && assigneeFilter ? assigneeFilter : undefined,
    reporter_id: showReporterFilter && reporterFilter ? reporterFilter : undefined,
    created_after: dateFrom || undefined,
    created_before: dateTo || undefined,
    stage_ids: stageFilter.length > 0 ? stageFilter : undefined,
  }), [
    debouncedSearch, statusFilter, priorityFilter, typeFilter,
    counterpartyFilter, projectFilter, assigneeFilter, reporterFilter,
    dateFrom, dateTo,
    showCounterpartyFilter, showAssigneeFilter, showReporterFilter, stageFilter
  ]);

  const filters = buildFilters() as NonNullable<Parameters<typeof ticketsApi.getAll>[2]>;
  const board = viewMode === 'board';
  const start = board ? 1 : page;
  const rows = useInfiniteQuery({
    queryKey: ['tickets', 'rows', filters, viewMode, start],
    initialPageParam: start,
    queryFn: ({ pageParam, signal }) => ticketsApi.getAll(pageParam, board ? 50 : 9, filters, signal),
    getNextPageParam: last => board && last.page < last.total_pages ? last.page + 1 : undefined,
  });
  const first = rows.data?.pages[0];
  const totalPages = first?.total_pages ?? 1;
  const totalItems = first?.total_items ?? 0;
  const loading = rows.isPending;
  const loaded = useRef(false);
  const initialLoad = loading && !loaded.current;
  useEffect(() => {
    if (!loading) loaded.current = true;
    if (!board && first && page > Math.max(1, totalPages)) setPage(1);
  }, [board, first, loading, page, totalPages, setPage]);

  const changes = usePendingStatuses();
  const shownTickets = (rows.data?.pages.flatMap(batch => batch.items) ?? []).map(item => {
    const change = changes.find(c => c.id === item.id);
    return change ? { ...item, status: change.status as typeof item.status } : item;
  });
  const loadMoreBoard = () => {
    if (rows.hasNextPage && !rows.isFetching) void rows.fetchNextPage();
  };
  const handlePageChange = (next: number) => setPage(next);

  const [highlightTicketId, setHighlightTicketId] = useState<string | null>(null);

  useEffect(() => {
    if (loading || initialLoad) return;

    const savedScroll = sessionStorage.getItem('tickets-scroll');
    const savedPage = sessionStorage.getItem('tickets-page');
    const savedHighlight = sessionStorage.getItem('tickets-highlight');

    if (savedScroll && savedPage && parseInt(savedPage, 10) === page) {
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          window.scrollTo({top:parseInt(savedScroll, 10), behavior:'instant'});

          if (savedHighlight) {
            setHighlightTicketId(savedHighlight);
            setTimeout(() => setHighlightTicketId(null), 2000);
          }

          sessionStorage.removeItem('tickets-scroll');
          sessionStorage.removeItem('tickets-page');
          sessionStorage.removeItem('tickets-highlight');
        });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [loading, initialLoad, page]);

  /* ── Сброс фильтров ── */
  const resetFilters = () => {
    setStatusFilter([]);
    setPriorityFilter('');
    setTypeFilter('');
    setCounterpartyFilter('');
    setProjectFilter([]);
    setStageFilter([]);
    setProjectStages([]);
    setAssigneeFilter('');
    setReporterFilter('');
    setSearch('');
    setDebouncedSearch('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };


  const globalPage = Object.values(filters).every(value => value === undefined) ? first : undefined;
  const counts = useQuery({
    queryKey: ['tickets', 'stats'],
    enabled: !loading,
    queryFn: async ({ signal }) => {
      if (globalPage && globalPage.total_pages <= 1 && globalPage.items.length === globalPage.total_items) {
        const items = globalPage.items;
        return {
          total: items.length,
          new: items.filter(t => String(t.status) === 'new').length,
          in_progress: items.filter(t => ['in_progress', 'open'].includes(t.status)).length,
          critical: items.filter(t => String(t.priority) === 'critical').length,
        };
      }
      const count = async (params: Parameters<typeof ticketsApi.getAll>[2]) =>
        (await ticketsApi.getAll(1, 1, params, signal)).total_items;
      const [total, fresh, in_progress, critical] = await Promise.all([
        globalPage?.total_items ?? count({}), count({ status: ['new'] }),
        count({ status: ['in_progress', 'open'] }), count({ priority: 'critical' }),
      ]);
      return { total, new: fresh, in_progress, critical };
    },
  });
  const stats = counts.data && changes.reduce(adjustCounts, counts.data);

  useEffect(() => {
    if (viewMode !== 'board' || loading || !shownTickets.length) {
      setFixedBoardScrollbarStyle((prev) => ({ ...prev, display: 'none' }));
      return;
    }

    let frame = 0;
    const run = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        syncBoardScrollbarMetrics();
      });
    };

    run();

    const board = boardScrollRef.current;
    const inner = boardInnerRef.current;

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && board && inner) {
      ro = new ResizeObserver(run);
      ro.observe(board);
      ro.observe(inner);
    }

    window.addEventListener('resize', run);
    window.addEventListener('scroll', run);

    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener('resize', run);
      window.removeEventListener('scroll', run);
    };
  }, [viewMode, loading, shownTickets.length, syncBoardScrollbarMetrics]);

  /* ── Счётчики ── */
  const hasFilters = !!(
    statusFilter.length || priorityFilter || typeFilter ||
    stageFilter.length ||
    (showCounterpartyFilter && counterpartyFilter) ||
    projectFilter.length ||
    (showAssigneeFilter && assigneeFilter) ||
    (showReporterFilter && reporterFilter) ||
    dateFrom || dateTo
    
  );
  const hasActiveFilters = !!(hasFilters || debouncedSearch);

  const activeFiltersCount = [
    statusFilter.length > 0,
    stageFilter.length > 0,
    !!priorityFilter,
    !!typeFilter,
    showCounterpartyFilter && !!counterpartyFilter,
    projectFilter.length > 0,
    showAssigneeFilter && !!assigneeFilter,
    showReporterFilter && !!reporterFilter,
    !!dateFrom,
    !!dateTo,
  ].filter(Boolean).length;

  /* ── Helpers ── */
  const getStatusLabel = (s: string) => STATUS_MAP[s]?.label || s;
  const getPriorityLabel = (p: string) => PRIORITY_MAP[p]?.label || p;

  const counterpartyOptions: DropdownOption[] = counterparties.map(c => ({
    value: c.id,
    label: c.name || c.legal_name || c.inn || 'Без названия',
    sublabel: c.inn ? `ИНН: ${c.inn}` : undefined,
  }));

  const projectOptions: DropdownOption[] = projects.map(p => ({
    value: p.id,
    label: p.name,
    sublabel: p.key,
  }));

  const stageOptions: DropdownOption[] = projectStages.map(s => {
    const project = projects.find(p => p.id === s.project_id);

    return {
      value: s.id,
      label: s.name,
      sublabel: project ? `${project.key} · этап ${s.execution_order}` : `Этап ${s.execution_order}`,
    };
  });

  const handleStatClick = (type: 'new' | 'in_progress' | 'critical') => {
    setPage(1);
    setProjectFilter([]);
    setTypeFilter('');

        setStageFilter([]);
    setProjectStages([]);
    setCounterpartyFilter('');
    setAssigneeFilter('');
    setReporterFilter('');
    setDateFrom('');
    setDateTo('');
    setSearch('');
    setDebouncedSearch('');

    if (type === 'new') {
      setStatusFilter(['new']);
      setPriorityFilter('');
    } else if (type === 'in_progress') {
      setStatusFilter(['in_progress', 'open']);
      setPriorityFilter('');
    } else if (type === 'critical') {
      setPriorityFilter('critical');
      setStatusFilter([]);
    }
  };

  const userOptions: DropdownOption[] = users.map(u => ({
    value: u.id,
    label: u.full_name || u.username || u.email || 'Без имени',
    sublabel: u.email,
  }));

  return {
    resetFilters, handleStatClick, activeFiltersCount, hasActiveFilters,
    counterpartyOptions, projectOptions, stageOptions, userOptions, getStatusLabel,
    getStatusColor, getPriorityLabel, getPriorityColor, getTypeColor, hasFilters,
    loadMoreBoard, loadTickets: rows.refetch, handlePageChange,
    initialLoad, loading, totalPages, totalItems, shownTickets, stats, highlightTicketId,
    boardHasMore: rows.hasNextPage, boardLoadingMore: rows.isFetchingNextPage, failed: rows.isError,
  };
}
