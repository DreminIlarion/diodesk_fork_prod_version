import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { TaskStatus } from '@/entities/types';
import type { useTaskBoardState } from './useTaskBoardState';
import type { useTaskQueries } from './useTaskQueries';

type BoardPosition = {
  key: string;
  left: number;
  top: number;
  areas: Record<string, { left: number; top: number; page: number }>;
};

// Keep only the last board position, never task contents.
const storageKey = 'tasks:board-position';

function readPosition(key: string): BoardPosition | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    return saved?.key === key ? saved : null;
  } catch {
    return null;
  }
}

export function useBoardNavigation({ boardScrollRef, cols, loading, more, moreCol, ctx, selStage, selTLabel }: ReturnType<typeof useTaskBoardState> & ReturnType<typeof useTaskQueries>) {
  const surface = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const boardKey = location.state?.restoreBoardKey ?? location.key;
  const restored = useRef(false);
  const attempted = useRef(new Set<string>());

  useLayoutEffect(() => {
    if (loading || moreCol || restored.current || !surface.current) return;
    const saved = readPosition(boardKey);
    if (!saved) {
      restored.current = true;
      return;
    }

    // Restore pages loaded with "Ещё" before applying vertical offsets.
    const next = cols.find(c =>
      c.tasks.has_next && c.tasks.page < saved.areas[c.status]?.page &&
      !attempted.current.has(`${c.status}:${c.tasks.page}`)
    );
    if (next) {
      attempted.current.add(`${next.status}:${next.tasks.page}`);
      void more(next.status);
      return;
    }

    restored.current = true;
    if (boardScrollRef.current) boardScrollRef.current.scrollLeft = saved.left;
    for (const area of surface.current.querySelectorAll<HTMLElement>('[data-scroll-area]')) {
      const offset = saved.areas[area.dataset.scrollArea!];
      if (offset) {
        area.scrollLeft = offset.left;
        area.scrollTop = offset.top;
      }
    }
    window.scrollTo(0, saved.top);
  }, [boardKey, boardScrollRef, cols, loading, more, moreCol]);

  function savePosition() {
    const saved: BoardPosition = {
      key: boardKey, left: boardScrollRef.current?.scrollLeft ?? 0, top: window.scrollY, areas: {},
    };
    for (const area of surface.current?.querySelectorAll<HTMLElement>('[data-scroll-area]') ?? []) {
      const name = area.dataset.scrollArea!;
      saved.areas[name] = {
        left: area.scrollLeft, top: area.scrollTop,
        page: cols.find(c => c.status === name)?.tasks.page ?? 1,
      };
    }
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {
      // Navigation still works when storage is disabled.
    }
    const search = new URLSearchParams(location.search);
    search.delete('create');
    return { boardKey, boardSearch: search.toString() };
  }

  function openTask({ id }: { id: string }) {
    navigate(`/tasks/${encodeURIComponent(id)}`, { state: savePosition() });
  }

  function createTask(status: TaskStatus = 'backlog', parentId?: string) {
    const query = new URLSearchParams();
    const context = ctx();
    if (parentId) query.set('parent_id', parentId);
    if (context.type === 'ticket') query.set('ticket_id', context.ticket_id);
    if (context.type === 'project') query.set('project_id', context.project_id);
    if (selStage) query.set('stage_id', selStage);
    if (status === 'todo') query.set('status', status);
    navigate({ pathname: '/tasks/new', search: query.toString() }, {
      state: { ...savePosition(), ticketLabel: selTLabel, origin: 'board' },
    });
  }

  return { openTask, createTask, surface };
}
