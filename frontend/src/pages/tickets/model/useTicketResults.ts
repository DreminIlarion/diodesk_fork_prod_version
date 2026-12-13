import { useEffect, useCallback } from 'react';
import { ticketsApi } from '@/entities/api/client';
import type { useTicketFilters } from './useTicketFilters';
import { STATUS_MAP, PRIORITY_MAP, TICKET_TYPES } from './config';
import { type DropdownOption } from './types';

export function useTicketResults({
  debouncedSearch, statusFilter, priorityFilter, typeFilter, showCounterpartyFilter,
  counterpartyFilter, projectFilter, showAssigneeFilter, assigneeFilter,
  showReporterFilter, reporterFilter, dateFrom, dateTo, stageFilter, setLoading, page,
  setTickets, setTotalPages, setTotalItems, setInitialLoad, viewMode, setBoardTickets,
  setBoardPage, setBoardTotalPages, boardLoadingMore, boardPage, boardTotalPages,
  setBoardLoadingMore, setPage, setStatusFilter, setPriorityFilter, setTypeFilter,
  setCounterpartyFilter, setProjectFilter, setStageFilter, setProjectStages,
  setAssigneeFilter, setReporterFilter, setSearch, setDebouncedSearch, setDateFrom,
  setDateTo, setStats, loading, boardTickets, setFixedBoardScrollbarStyle,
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

  // 5. В loadTickets — не сбрасывать page
  const loadTickets = useCallback(async (targetPage?: number) => {
    setLoading(true);
    const p = targetPage ?? page;

    try {
      const response = await ticketsApi.getAll(p, 9, buildFilters());
      setTickets(response.items);
      setTotalPages(response.total_pages);
      setTotalItems(response.total_items);
    } catch (e) {
      console.error('loadTickets error:', e);
    } finally {
      setLoading(false);
      setInitialLoad(false);
    }
  }, [buildFilters, page]);

  useEffect(() => {
    if (viewMode === 'list') {
      loadTickets();
    }
  }, [viewMode, loadTickets]);

  const reloadBoard = useCallback(async () => {
    setLoading(true);

    try {
      const res = await ticketsApi.getAll(1, 50, buildFilters());

      setBoardTickets(res.items);
      setBoardPage(1);
      setBoardTotalPages(res.total_pages);

      // чтобы счетчик "всего" в хедере был правильный
      setTotalItems(res.total_items);
    } catch (e) {
      console.error('reloadBoard error:', e);
      setBoardTickets([]);
      setBoardPage(1);
      setBoardTotalPages(1);
    } finally {
      setLoading(false);
      setInitialLoad(false);
    }
  }, [buildFilters]);

  const loadMoreBoard = useCallback(async () => {
    if (boardLoadingMore) return;
    if (boardPage >= boardTotalPages) return;

    const nextPage = boardPage + 1;
    setBoardLoadingMore(true);

    try {
      const res = await ticketsApi.getAll(nextPage, 50, buildFilters());

      setBoardTickets((prev) => {
        const m = new Map(prev.map((t) => [t.id, t]));
        for (const t of res.items) m.set(t.id, t);
        return Array.from(m.values());
      });

      setBoardPage(nextPage);
      setBoardTotalPages(res.total_pages);
    } catch (e) {
      console.error('loadMoreBoard error:', e);
    } finally {
      setBoardLoadingMore(false);
    }
  }, [boardLoadingMore, boardPage, boardTotalPages, buildFilters]);

  useEffect(() => {
    if (viewMode === 'board') {
      reloadBoard();
    }
  }, [viewMode, reloadBoard]);

  /* ── Пагинация ── */
  const handlePageChange = (pageNum: number) => {
    setPage(pageNum); // загрузка пойдёт через useEffect(() => loadTickets(), [loadTickets])
  };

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


  const loadStats = useCallback(async () => {
    try {
      // Заявки БЕЗ фильтров — общая статистика
      const allRes = await ticketsApi.getAll(1, 1, {});
      const total = allRes.total_items;

      // Новые
      const newRes = await ticketsApi.getAll(1, 1, { status: ['new'] });
      const newCount = newRes.total_items;

      // В работе
      const progressRes = await ticketsApi.getAll(1, 1, { status: ['in_progress', 'open'] });
      const progressCount = progressRes.total_items;

      // Критические
      const criticalRes = await ticketsApi.getAll(1, 1, { priority: 'critical' });
      const criticalCount = criticalRes.total_items;

      setStats({
        total,
        new: newCount,
        in_progress: progressCount,
        critical: criticalCount,
      });
    } catch (e) {
      console.error('loadStats error:', e);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);


  useEffect(() => {
    if (viewMode !== 'board' || loading || !boardTickets.length) {
      setFixedBoardScrollbarStyle((prev) => ({ ...prev, display: 'none' }));
      return;
    }

    const run = () => {
      requestAnimationFrame(syncBoardScrollbarMetrics);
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
      ro?.disconnect();
      window.removeEventListener('resize', run);
      window.removeEventListener('scroll', run);
    };
  }, [viewMode, loading, boardTickets.length, syncBoardScrollbarMetrics]);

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
  const getStatusColor = (s: string) => STATUS_MAP[s]?.color || 'status-closed';
  const getPriorityColor = (p: string) => PRIORITY_MAP[p]?.color || 'priority-medium';
  const getTypeColor = (t: string) => TICKET_TYPES.find(x => x.value === t)?.color || 'type-other';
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
    reloadBoard, loadMoreBoard, loadTickets, handlePageChange,
  };
}
