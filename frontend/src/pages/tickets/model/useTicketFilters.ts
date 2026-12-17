import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { counterpartiesApi, projectsApi, usersApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { TicketListItem, Counterparty, Project, ProjectStageResponse, SimpleUser } from '@/entities/types';
import { type TicketsViewMode } from './types';
import { sameStringArray, toItems } from '../lib/helpers';

const filterKeys = new Set([
  'search', 'status', 'priority', 'ticket_type', 'type', 'counterparty_id', 'project_id',
  'stage_id', 'assignee_id', 'reporter_id', 'created_after', 'created_before', 'page',
]);

function getMultiParam(params: URLSearchParams, key: string) {
  return params.getAll(key).flatMap(value => value.split(',')).map(value => value.trim()).filter(Boolean);
}

export function useTicketFilters() {


  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const lastSyncedQueryRef = useRef(searchParams.toString());
  const userId = user?.id || user?.user_id;
  const storageKey = userId ? 'tickets:filters:' + userId : null;
  // Явная ссылка из проекта или дашборда имеет приоритет над сохранёнными фильтрами.
  const [initialParams] = useState(() => {
    if (searchParams.toString() || !storageKey) return searchParams;
    try {
      return new URLSearchParams(localStorage.getItem(storageKey) ?? '');
    } catch {
      return searchParams;
    }
  });

  const [stats, setStats] = useState<{
    total: number; new: number; in_progress: number; critical: number;
  } | null>(null);




  /* ── Роли ── */
  const roles = user?.roles ?? [];
  const isCustomer = roles.includes('customer');
  const isCustomerAdmin = roles.includes('customer_admin');
  const isClientUser = isCustomer || isCustomerAdmin;

  const showCounterpartyFilter = !isClientUser;
  const showAssigneeFilter = !isClientUser;
  const showReporterFilter = !isCustomer;
  const showAssigneeCol = !isClientUser;
  const showReporterCol = !isCustomer;

  const boardScrollRef = useRef<HTMLDivElement>(null);
  const boardInnerRef = useRef<HTMLDivElement>(null);


  const bottomTrackRef = useRef<HTMLDivElement>(null);

  const scrollbarThumbPercentRef = useRef(20);
  const scrollRafRef = useRef<number | null>(null);

  const [boardScrollWidth, setBoardScrollWidth] = useState(0);
  const [boardViewportWidth, setBoardViewportWidth] = useState(0);

  const scrollbarDragRef = useRef<{
    startX: number;
    startScrollLeft: number;
  } | null>(null);

  const [fixedBoardScrollbarStyle, setFixedBoardScrollbarStyle] = useState<React.CSSProperties>({
    position: 'fixed',
    left: 0,
    width: 0,
    bottom: 12,
    zIndex: 55,
    display: 'none',
  });

  const updateThumbPosition = useCallback(() => {
    const board = boardScrollRef.current;
    const track = bottomTrackRef.current;
    const thumb = track?.querySelector<HTMLElement>('[data-scroll-thumb="true"]');

    if (!board || !track || !thumb) return;

    const boardMax = board.scrollWidth - board.clientWidth;
    if (boardMax <= 0) {
      thumb.style.transform = 'translateX(0px)';
      return;
    }

    const progress = Math.min(Math.max(board.scrollLeft / boardMax, 0), 1);
    const trackWidth = track.clientWidth;
    const thumbWidth = thumb.offsetWidth;
    const maxTravel = Math.max(trackWidth - thumbWidth, 0);

    thumb.style.transform = `translateX(${progress * maxTravel}px)`;
  }, []);

  const handleBoardScroll = useCallback(() => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      updateThumbPosition();
    });
  }, [updateThumbPosition]);

  const syncBoardScrollbarMetrics = useCallback(() => {
    const board = boardScrollRef.current;
    const inner = boardInnerRef.current;
    const track = bottomTrackRef.current;
    const thumb = track?.querySelector<HTMLElement>('[data-scroll-thumb="true"]');

    if (!board || !inner) {
      setFixedBoardScrollbarStyle((prev) =>
        prev.display === 'none' ? prev : { ...prev, display: 'none' }
      );
      return;
    }

    const contentWidth = inner.scrollWidth;
    const viewportWidth = board.clientWidth;
    const rect = board.getBoundingClientRect();

    const hasHorizontalOverflow = contentWidth > viewportWidth + 2;

    const thumbPercent = Math.min(Math.max((viewportWidth / contentWidth) * 100, 8), 100);
    scrollbarThumbPercentRef.current = thumbPercent;

    if (thumb) {
      thumb.style.width = `${thumbPercent}%`;
    }

    setBoardScrollWidth((prev) => (prev === contentWidth ? prev : contentWidth));
    setBoardViewportWidth((prev) => (prev === viewportWidth ? prev : viewportWidth));

    setFixedBoardScrollbarStyle((prev) => {
      const newStyle: React.CSSProperties = {
        position: 'fixed',
        left: rect.left,
        width: rect.width,
        bottom: 12,
        zIndex: 55,
        display: hasHorizontalOverflow ? 'block' : 'none',
        pointerEvents: 'auto',
      };

      if (
        prev.display === newStyle.display &&
        prev.left === newStyle.left &&
        prev.width === newStyle.width &&
        prev.bottom === newStyle.bottom
      ) {
        return prev;
      }
      return newStyle;
    });

    updateThumbPosition();
  }, [updateThumbPosition]);



  const handleScrollbarPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const board = boardScrollRef.current;
    if (!board) return;

    e.preventDefault();
    scrollbarDragRef.current = {
      startX: e.clientX,
      startScrollLeft: board.scrollLeft,
    };

    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const handleScrollbarPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const dragState = scrollbarDragRef.current;
    const board = boardScrollRef.current;
    const track = bottomTrackRef.current;

    if (!dragState || !board || !track) return;

    const trackWidth = track.clientWidth;
    const thumbPercent = scrollbarThumbPercentRef.current;
    const thumbWidth = trackWidth * (thumbPercent / 100);
    const thumbTravel = Math.max(trackWidth - thumbWidth, 1);
    const boardMax = Math.max(board.scrollWidth - board.clientWidth, 0);

    const deltaX = e.clientX - dragState.startX;
    const scrollDelta = (deltaX / thumbTravel) * boardMax;

    board.scrollLeft = dragState.startScrollLeft + scrollDelta;
  }, []);

  const handleScrollbarPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    scrollbarDragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch { }
  }, []);

  const handleScrollbarTrackClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const board = boardScrollRef.current;
    const track = bottomTrackRef.current;

    if (!board || !track) return;
    if ((e.target as HTMLElement).dataset.scrollThumb === 'true') return;

    const rect = track.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const maxScroll = board.scrollWidth - board.clientWidth;

    board.scrollTo({
      left: ratio * maxScroll,
      behavior: 'smooth',
    });
  }, []);
  /* ── State ── */
const initialSearch = initialParams.get('search') || '';
const initialStatus = getMultiParam(initialParams, 'status');
const initialPriority = initialParams.get('priority') || '';
const initialType =
  initialParams.get('ticket_type') || initialParams.get('type') || '';
const initialCounterparty = initialParams.get('counterparty_id') || '';
const initialProjects = getMultiParam(initialParams, 'project_id');
const initialStages = getMultiParam(initialParams, 'stage_id');
const initialAssignee = initialParams.get('assignee_id') || '';
const initialReporter = initialParams.get('reporter_id') || '';
const initialDateFrom = initialParams.get('created_after') || '';
const initialDateTo = initialParams.get('created_before') || '';

  const [tickets, setTickets] = useState<TicketListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);

const [statusFilter, setStatusFilter] = useState<string[]>(initialStatus);
const [priorityFilter, setPriorityFilter] = useState(initialPriority);
const [typeFilter, setTypeFilter] = useState(initialType);
const [counterpartyFilter, setCounterpartyFilter] = useState(initialCounterparty);
const [projectFilter, setProjectFilter] = useState<string[]>(initialProjects);
const [stageFilter, setStageFilter] = useState<string[]>(initialStages);
const [assigneeFilter, setAssigneeFilter] = useState(initialAssignee);
const [reporterFilter, setReporterFilter] = useState(initialReporter);
const [dateFrom, setDateFrom] = useState(initialDateFrom);
const [dateTo, setDateTo] = useState(initialDateTo);

  const [projectStages, setProjectStages] = useState<ProjectStageResponse[]>([]);

  const [loadingStages, setLoadingStages] = useState(false);

  const [showFilters, setShowFilters] = useState(false);

  const [counterparties, setCounterparties] = useState<Counterparty[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [loadingCounterparties, setLoadingCounterparties] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [viewMode, setViewMode] = useState<TicketsViewMode>('list');
  // --- Kanban data (догрузка) ---
  const [boardTickets, setBoardTickets] = useState<TicketListItem[]>([]);
  const [boardPage, setBoardPage] = useState(1);
  const [boardTotalPages, setBoardTotalPages] = useState(1);
  const [boardLoadingMore, setBoardLoadingMore] = useState(false);

  const boardHasMore = boardPage < boardTotalPages;

  // Что показываем в UI
  const shownTickets = viewMode === 'board' ? boardTickets : tickets;


  useEffect(() => {
    const saved = localStorage.getItem('tickets-view-mode') as TicketsViewMode | null;
    if (saved === 'list' || saved === 'board') setViewMode(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem('tickets-view-mode', viewMode);
  }, [viewMode]);


  // 1. Читать page из URL
  const initialPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const [page, setPage] = useState(initialPage);

// Синхронизация всех фильтров и страницы с URL
useEffect(() => {
  const currentQuery = searchParams.toString();

  // URL изменился извне — например, при переходе назад/вперёд.
  // Восстанавливаем фильтры из URL.
  if (lastSyncedQueryRef.current !== currentQuery) {
    lastSyncedQueryRef.current = currentQuery;

    const urlSearch = searchParams.get('search') || '';
    const urlStatus = getMultiParam(searchParams, 'status');
    const urlPriority = searchParams.get('priority') || '';
    const urlType =
      searchParams.get('ticket_type') || searchParams.get('type') || '';
    const urlCounterparty = searchParams.get('counterparty_id') || '';
    const urlProjects = getMultiParam(searchParams, 'project_id');
    const urlStages = getMultiParam(searchParams, 'stage_id');
    const urlAssignee = searchParams.get('assignee_id') || '';
    const urlReporter = searchParams.get('reporter_id') || '';
    const urlDateFrom = searchParams.get('created_after') || '';
    const urlDateTo = searchParams.get('created_before') || '';
    const parsedPage = parseInt(searchParams.get('page') || '1', 10);
    const urlPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    setSearch((prev) => (prev === urlSearch ? prev : urlSearch));
    setDebouncedSearch((prev) =>
      prev === urlSearch ? prev : urlSearch,
    );
    setStatusFilter((prev) =>
      sameStringArray(prev, urlStatus) ? prev : urlStatus,
    );
    setPriorityFilter((prev) =>
      prev === urlPriority ? prev : urlPriority,
    );
    setTypeFilter((prev) => (prev === urlType ? prev : urlType));
    setCounterpartyFilter((prev) =>
      prev === urlCounterparty ? prev : urlCounterparty,
    );
    setProjectFilter((prev) =>
      sameStringArray(prev, urlProjects) ? prev : urlProjects,
    );
    setStageFilter((prev) =>
      sameStringArray(prev, urlStages) ? prev : urlStages,
    );
    setAssigneeFilter((prev) =>
      prev === urlAssignee ? prev : urlAssignee,
    );
    setReporterFilter((prev) =>
      prev === urlReporter ? prev : urlReporter,
    );
    setDateFrom((prev) => (prev === urlDateFrom ? prev : urlDateFrom));
    setDateTo((prev) => (prev === urlDateTo ? prev : urlDateTo));
    setPage((prev) => (prev === urlPage ? prev : urlPage));

    return;
  }

  // Фильтры изменились в интерфейсе — записываем их в URL.
  const next = new URLSearchParams();

  const setSingleParam = (key: string, value: string) => {
    if (value) next.set(key, value);
    else next.delete(key);
  };

  const setMultiParam = (key: string, values: string[]) => {
    next.delete(key);
    values
      .map((value) => value.trim())
      .filter(Boolean)
      .forEach((value) => next.append(key, value));
  };

  setSingleParam('search', debouncedSearch.trim());
  setMultiParam('status', statusFilter);
  setSingleParam('priority', priorityFilter);

  // ticket_type — основное имя параметра; type удаляем как старый вариант.
  setSingleParam('ticket_type', typeFilter);

  setSingleParam('counterparty_id', counterpartyFilter);
  setMultiParam('project_id', projectFilter);
  setMultiParam('stage_id', stageFilter);
  setSingleParam('assignee_id', assigneeFilter);
  setSingleParam('reporter_id', reporterFilter);
  setSingleParam('created_after', dateFrom);
  setSingleParam('created_before', dateTo);
  // Запоминаем только фильтры, без номера страницы и посторонних параметров.
  if (storageKey) {
    try {
      const filters = next.toString();
      if (filters) localStorage.setItem(storageKey, filters);
      else localStorage.removeItem(storageKey);
    } catch { /* Синхронизация URL работает и при недоступном хранилище. */ }
  }
  for (const [key, value] of searchParams) {
    if (!filterKeys.has(key)) next.append(key, value);
  }
  setSingleParam('page', page > 1 ? String(page) : '');

  const nextQuery = next.toString();

  if (nextQuery !== currentQuery) {
    // Помечаем обновление, чтобы не принять собственную запись за внешний переход.
    lastSyncedQueryRef.current = nextQuery;
    setSearchParams(next, { replace: true });
  }
}, [
  searchParams,
  setSearchParams,
  storageKey,
  page,
  debouncedSearch,
  statusFilter,
  priorityFilter,
  typeFilter,
  counterpartyFilter,
  projectFilter,
  stageFilter,
  assigneeFilter,
  reporterFilter,
  dateFrom,
  dateTo,
]);

  // 3. Сохранение состояния
  const saveScrollState = useCallback((ticketId?: string) => {
    sessionStorage.setItem('tickets-scroll', String(window.scrollY));
    sessionStorage.setItem('tickets-page', String(page));
    if (ticketId) sessionStorage.setItem('tickets-highlight', ticketId);
  }, [page]);

  // 4. Восстановление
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



  /* ── Debounce поиска ── */
  useEffect(() => {
    if (search === debouncedSearch) return;
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search, debouncedSearch]);

  /* ── Загрузка проектов для клиентов ── */
  useEffect(() => {
    if (!isClientUser) return;
    setLoadingProjects(true);
    collectPages((page, size) => projectsApi.getMyProjects('all', page, size))
      .then((res: any) => setProjects(toItems<Project>(res)))
      .catch(() => setProjects([]))
      .finally(() => setLoadingProjects(false));
  }, [isClientUser]);



  /* ── Загрузка справочников при открытии фильтров ── */
  useEffect(() => {
    if (!showFilters && !counterpartyFilter && !projectFilter.length && !assigneeFilter && !reporterFilter) return;

    if (showCounterpartyFilter && counterparties.length === 0) {
      setLoadingCounterparties(true);
      collectPages((page, size) => counterpartiesApi.getAll(page, size))
        .then(res => setCounterparties(toItems<Counterparty>(res)))
        .catch(() => setCounterparties([]))
        .finally(() => setLoadingCounterparties(false));
    }

    if (!isClientUser && projects.length === 0) {
      setLoadingProjects(true);
      collectPages((page, size) => projectsApi.getAll(page, size))
        .then(res => setProjects(toItems<Project>(res)))
        .catch(() => setProjects([]))
        .finally(() => setLoadingProjects(false));
    }

    if ((showAssigneeFilter || showReporterFilter) && users.length === 0) {
      setLoadingUsers(true);
      usersApi.directory()
        .then(res => setUsers(toItems<SimpleUser>(res)))
        .catch(() => setUsers([]))
        .finally(() => setLoadingUsers(false));
    }
  }, [showFilters, counterpartyFilter, projectFilter, assigneeFilter, reporterFilter]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (projectFilter.length === 0) {
        setProjectStages([]);
        setStageFilter(prev => prev.length ? [] : prev);
        return;
      }

      setLoadingStages(true);

      try {
        const allStages: ProjectStageResponse[] = [];

        for (const projectId of projectFilter) {
          try {
            const project = await projectsApi.getById(projectId);
            allStages.push(...(project.stages ?? []));
          } catch {
            // пропускаем недоступные проекты
          }
        }

        if (cancelled) return;

        allStages.sort((a, b) => a.execution_order - b.execution_order);

        setProjectStages(allStages);

        // Сбросить этапы, которые больше не принадлежат выбранным проектам
        setStageFilter(prev => {
          const next = prev.filter(id => allStages.some(s => s.id === id));
          return next.length === prev.length ? prev : next;
        });
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load stages:', error);
          setProjectStages([]);
        }
      } finally {
        if (!cancelled) setLoadingStages(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [projectFilter]);

  // Сбрасываем страницу вместе с действием пользователя. Восстановление URL выше
  // использует исходные сеттеры, чтобы сохранить страницу при возврате из заявки.
  function filterChange<T>(set: React.Dispatch<React.SetStateAction<T>>) {
    return (value: React.SetStateAction<T>) => {
      setPage(1);
      set(value);
    };
  }

  return {
    debouncedSearch, statusFilter, priorityFilter, typeFilter, showCounterpartyFilter,
    counterpartyFilter, projectFilter, showAssigneeFilter, assigneeFilter,
    showReporterFilter, reporterFilter, dateFrom, dateTo, stageFilter, setLoading, page,
    setTickets, setTotalPages, setTotalItems, setInitialLoad, viewMode, setBoardTickets,
    setBoardPage, setBoardTotalPages, boardLoadingMore, boardPage, boardTotalPages,
    setBoardLoadingMore, setPage, setProjectStages, setSearch,
    setStatusFilter: filterChange(setStatusFilter),
    setPriorityFilter: filterChange(setPriorityFilter),
    setTypeFilter: filterChange(setTypeFilter),
    setCounterpartyFilter: filterChange(setCounterpartyFilter),
    setProjectFilter: filterChange(setProjectFilter),
    setStageFilter: filterChange(setStageFilter),
    setAssigneeFilter: filterChange(setAssigneeFilter),
    setReporterFilter: filterChange(setReporterFilter),
    setDebouncedSearch: filterChange(setDebouncedSearch),
    setDateFrom: filterChange(setDateFrom),
    setDateTo: filterChange(setDateTo),
    setStats, loading, boardTickets, setFixedBoardScrollbarStyle,
    syncBoardScrollbarMetrics, boardScrollRef, boardInnerRef, counterparties, projects,
    projectStages, users, initialLoad, isClientUser, totalItems, navigate, stats,
    search, setShowFilters, showFilters, setViewMode, loadingCounterparties,
    loadingProjects, loadingStages, loadingUsers, shownTickets, handleBoardScroll,
    boardHasMore, boardScrollWidth, boardViewportWidth, fixedBoardScrollbarStyle,
    bottomTrackRef, handleScrollbarTrackClick, handleScrollbarPointerDown,
    handleScrollbarPointerMove, handleScrollbarPointerUp, scrollbarThumbPercentRef,
    showAssigneeCol, showReporterCol, saveScrollState, highlightTicketId, totalPages,
  };
}
