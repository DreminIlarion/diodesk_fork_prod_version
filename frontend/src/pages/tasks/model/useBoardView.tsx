import type { useTaskQueries } from './useTaskQueries';
import { useDirectorySearch } from './useDirectorySearch';
import { useCallback, useMemo } from 'react';
import React from 'react';
import { FolderOpen, Ticket, User, Layers, UserCheck } from 'lucide-react';
import { ticketsApi } from '@/entities/api/client';
import type { useTaskBoardState } from './useTaskBoardState';
import { withParentSummaries } from '../lib/taskHierarchy';
import { getTaskTicketNumber } from '../lib/taskUtils';
import { type CtxMode } from './types';

export function useBoardView({
  q, visibleStatuses, cols, fp, fo, staff, ticketLabelsRef, ticketNumbersRef,
  drag, boardScrollRef, scrollbarDragRef, bottomTrackRef, scrollbarThumbPercentRef
}: ReturnType<typeof useTaskBoardState> & ReturnType<typeof useTaskQueries>) {

  const ql = q.trim().toLowerCase();
  const board = useMemo(() => withParentSummaries(cols), [cols]);
  const statusCounts = new Map(cols.map(c => [c.status, c.tasks.total_items]));
  const hiddenCount = cols.reduce((sum, c) =>
    visibleStatuses.includes(c.status) ? sum : sum + c.tasks.total_items, 0);

  const disp = useMemo(() => {
    const byStatus = board.filter(c => visibleStatuses.includes(c.status));

    if (!ql) return byStatus;

    return byStatus.map((c) => ({
      ...c,
      tasks: {
        ...c.tasks,
        items: c.tasks.items.filter((t) => {
          const ticketNo = t.source_ticket?.number ?? getTaskTicketNumber(t) ?? '';
          return (
            t.title.toLowerCase().includes(ql) ||
            t.number.toLowerCase().includes(ql) ||
            String(t.description ?? '').toLowerCase().includes(ql) ||
            [t.project?.name,t.project?.key,t.stage_name,t.source_ticket?.title].some(v => v?.toLowerCase().includes(ql)) ||
            ticketNo.toLowerCase().includes(ql)
          );
        }),
      },
    }));
  }, [board, ql, visibleStatuses]);

  const hf = fp.length > 0 || fo;
  const done = statusCounts.get('done') ?? 0;

  const ctxTabs = [
    { id: 'my' as CtxMode, label: 'Мои задачи', icon: User },
    ...(staff ? [{ id: 'internal' as CtxMode, label: 'Все', icon: Layers }] : []),
    { id: 'project' as CtxMode, label: 'По проекту', icon: FolderOpen },
    ...(staff ? [{ id: 'assignee' as CtxMode, label: 'По исполнителю', icon: UserCheck }] : []),
    ...(staff ? [{ id: 'ticket' as CtxMode, label: 'По заявке', icon: Ticket }] : []),
  ];

  const ldTicketsAsync = useCallback(
    async (search: string, p: number) => {
      const r = await ticketsApi.getAll(p, 100, {
        query: search || undefined,
      });
      const items = r.items.map((t: any) => {
        const label = `${t.number} — ${t.title}`;
        ticketLabelsRef.current[t.id] = label;
        ticketNumbersRef.current[t.id] = t.number;
        return { value: t.id, label };
      });
      return { items, hasNext: r.has_next };
    },
    [ticketLabelsRef, ticketNumbersRef],
  );

  const directory = useDirectorySearch();
  const ldProjAsync = useCallback(async (search: string, p: number) => {
    const { items: f, has_next } = await directory.projects(search, p);
    return {
      items: f.map((x) => ({
        value: x.id,
        label: x.name,
        sublabel: x.key,
        icon: <FolderOpen className="w-4 h-4 text-amber-500" />,
      })),
      hasNext: has_next,
    };
  }, [directory]);

  const ldAssAsync = useCallback(async (search: string, p: number) => {
    const { items: f, has_next } = await directory.users(search, p);
    return {
      items: f.map((u) => ({
        value: u.id,
        label: u.full_name || u.username || u.email,
        sublabel: u.email,
      })),
      hasNext: has_next,
    };
  }, [directory]);

  const dragInfo = drag
    ? (() => {
      const t = cols.flatMap((c) => c.tasks.items).find((x) => x.id === drag.id);
      return t ? { id: drag.id, from: drag.from, title: t.title, number: t.number } : null;
    })()
    : null;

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
    } catch {
      // Игнорируем
    }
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

  return {
    done, statusCounts, hiddenCount, hf, ctxTabs, ldProjAsync, ldTicketsAsync, ldAssAsync, disp,
    handleScrollbarTrackClick, handleScrollbarPointerDown, handleScrollbarPointerMove,
    handleScrollbarPointerUp, dragInfo,
  };
}
