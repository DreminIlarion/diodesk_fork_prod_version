import { useQuery } from '@tanstack/react-query';
import { ticketsApi } from '@/entities/api/client';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useState, useCallback, useEffect, useRef } from 'react';
import React from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { directories } from '@/entities/api/directories';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import type { TaskStatus, TaskPriority, TaskKanbanContext, SimpleUser, CounterpartyCustomer } from '@/entities/types';
import { type CtxMode, type LastMove, type ViewMode } from './types';
import { COL_ORDER } from './config';

export function useTaskBoardState() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { toast } = useToast();


  const { state } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const setFilter = useCallback((patch: Record<string, string | null>) => {
    // BrowserRouter updates the URL before a deferred board render completes.
    // Merge rapid changes with the latest URL, not a stale render snapshot.
    setSearchParams(() => {
      const next = new URLSearchParams(window.location.search);
      Object.entries(patch).forEach(([k, v]) => {
        if (v === null || v === '') next.delete(k);
        else next.set(k, v);
      });
      return next;
    }, { replace: true, state });
  }, [setSearchParams, state]);

  const up = searchParams.get('project_id');
  const ua = searchParams.get('assignee_id');
  const ut = searchParams.get('ticket_id');

  const boardScrollRef = useRef<HTMLDivElement>(null);
  const boardInnerRef = useRef<HTMLDivElement>(null);
  const bottomTrackRef = useRef<HTMLDivElement>(null);

  // Метрики и анимация скролла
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

  const staff = canViewTasks(user);




  const mode = (searchParams.get('mode') as CtxMode)
    ?? (up ? 'project' : ua ? 'assignee' : ut ? 'ticket' : 'my');
  const selP = mode === 'project' ? up ?? '' : '';
  const selA = mode === 'assignee' ? ua ?? '' : '';
  const selT = mode === 'ticket' ? ut ?? '' : '';
  const selStage = selP ? searchParams.get('stage_id') ?? '' : '';

  function setMode(next: CtxMode) {
    if (next === mode) return;
    setSelTLabel('');
    setFilter({
      mode: next === 'my' ? null : next,
      project_id: null,
      stage_id: null,
      ticket_id: null,
      assignee_id: null,
    });
  }

  const [projectName,setProjectName] = useState('');
  const [projectStages, setProjectStages] = useState<any[]>([]);
  const [loadingStages, setLoadingStages] = useState(false);
  const [selTLabel, setSelTLabel] = useState('');
  const ticketLabelsRef = useRef<Record<string, string>>({});
  const ticketNumbersRef = useRef<Record<string, string>>({});
  const ticket = useQuery({
    queryKey: ['tickets','task-filter',selT],
    enabled: !!selT && !ticketNumbersRef.current[selT],
    queryFn: () => ticketsApi.getById(selT),
    staleTime: 60_000,
  });
  const selectedTicketNumber = ticketNumbersRef.current[selT] || ticket.data?.number;
  const selectedTicketLabel = ticketLabelsRef.current[selT] ||
    (ticket.data ? ticket.data.number + ' — ' + ticket.data.title : '');

  const [moreCol, setMoreCol] = useState<TaskStatus | null>(null);

  const [drag, setDrag] = useState<{ id: string; from: TaskStatus } | null>(null);
  const [dragO, setDragO] = useState<TaskStatus | null>(null);

  const [highlightTaskId, setHighlightTaskId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [lastMove, setLastMove] = useState<LastMove | null>(null);

  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const highlightMovedTask = useCallback((id: string) => {
    setHighlightTaskId(id);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => {
      setHighlightTaskId(null);
    }, 4000);
  }, []);

  const showUndoMove = useCallback((move: LastMove) => {
    setLastMove(move);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setLastMove(null);
    }, 20000);
  }, []);

  const pauseUndoTimer = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  const resumeUndoTimer = useCallback(() => {
    if (!lastMove) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setLastMove(null);
    }, 10000);
  }, [lastMove]);

  const revealTask = useCallback((id: string) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const elements = document.querySelectorAll<HTMLElement>('[data-task-id]');
        const element = Array.from(elements).find((el) => el.getAttribute('data-task-id') === id);
        element?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'center',
        });
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    };
  }, []);

  const q = searchParams.get('q') ?? '';
    const fp = (searchParams.get('priorities')?.split(',').filter(Boolean) ?? []) as TaskPriority[];
  const fo = searchParams.get('overdue') === '1';
  const setQ = (v: string) => setFilter({ q: v });
  const setFp = (v: TaskPriority[] | ((prev: TaskPriority[]) => TaskPriority[])) => {
    const current=(new URLSearchParams(window.location.search).get('priorities')?.split(',').filter(Boolean)??[]) as TaskPriority[];
    const next = typeof v === 'function' ? v(current) : v;
    setFilter({ priorities: next.join(',') || null });
  };
  const setFo = (v: boolean | ((prev: boolean) => boolean)) => {
    const current=new URLSearchParams(window.location.search).get('overdue')==='1';
    const next = typeof v === 'function' ? v(current) : v;
    setFilter({ overdue: next ? '1' : null });
  };
  const [sf, setSf] = useState(false);
    const VISIBLE_STATUSES_KEY = 'tasks-visible-statuses';

  const [visibleStatuses, setVisibleStatuses] = useState<TaskStatus[]>(() => {
    try {
      const raw = localStorage.getItem(VISIBLE_STATUSES_KEY);
      if (!raw) return [...COL_ORDER];
      const parsed = JSON.parse(raw) as TaskStatus[];
      const valid = parsed.filter((s) => COL_ORDER.includes(s));
      return valid.length ? valid : [...COL_ORDER];
    } catch {
      return [...COL_ORDER];
    }
  });

  const [showStatusFilter, setShowStatusFilter] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(VISIBLE_STATUSES_KEY, JSON.stringify(visibleStatuses));
    } catch {
      // noop
    }
  }, [visibleStatuses]);


  const [profileUser, setProfileUser] = useState<SimpleUser | CounterpartyCustomer | null>(null);

    const viewMode = (searchParams.get('view') ?? 'kanban') as ViewMode;
  const setViewMode = (v: ViewMode) => setFilter({ view: v === 'kanban' ? null : v });

  useEffect(() => {
    let cancelled = false;
    if (!selP) {
      setProjectName('');
      setProjectStages([]);
      setLoadingStages(false);
      return;
    }
    setLoadingStages(true);
    directories.project(selP)
      .then(proj => {
        if (cancelled) return;
        setProjectName(proj.name);
        const sorted = [...(proj.stages ?? [])].sort(
          (a: any, b: any) => a.execution_order - b.execution_order,
        );
        setProjectStages(sorted);
        if (selStage && !sorted.some((s: any) => s.id === selStage)) {
          setFilter({ stage_id: null });
        }
      })
      .catch(() => { if (!cancelled) setProjectStages([]); })
      .finally(() => { if (!cancelled) setLoadingStages(false); });
    return () => { cancelled = true; };
  }, [selP, selStage, setFilter]);

  const ctx = useCallback((): TaskKanbanContext => {
    if (mode === 'project' && selP) return { type: 'project', project_id: selP };
    if (mode === 'ticket' && selT) return { type: 'ticket', ticket_id: selT };
    if (mode === 'assignee' && selA) return { type: 'assignee', assignee_id: selA };
    if (mode === 'internal') return { type: 'internal' };
    return { type: 'my' };
  }, [mode, selP, selA, selT]);

  return {
    boardScrollRef, bottomTrackRef, scrollRafRef, boardInnerRef,
    setFixedBoardScrollbarStyle, scrollbarThumbPercentRef, setBoardScrollWidth,
    setBoardViewportWidth, viewMode, mode, selP, selT, selA,
    ctx, selStage, toast,
    fo, setMoreCol, showUndoMove, highlightMovedTask, revealTask,
    setDrag, setDragO, drag, lastMove,
    setLastMove, q, visibleStatuses, fp, staff, ticketLabelsRef, ticketNumbersRef,
    scrollbarDragRef, setQ, setSf, sf, setFp, setFo, setFilter,
    setShowStatusFilter, showStatusFilter, setVisibleStatuses, setMode,
    projectStages, loadingStages, navigate, setSelTLabel, setProfileUser,
    setViewMode, dragO, highlightTaskId, moreCol,
    boardScrollWidth, boardViewportWidth, fixedBoardScrollbarStyle, pauseUndoTimer,
    resumeUndoTimer, selTLabel: selectedTicketLabel || selTLabel, selectedTicketNumber, projectName,
    profileUser,
  };
}
