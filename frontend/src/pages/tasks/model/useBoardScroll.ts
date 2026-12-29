import type { useTaskQueries } from './useTaskQueries';
import { useCallback, useEffect } from 'react';
import React from 'react';
import type { useTaskBoardState } from './useTaskBoardState';

export function useBoardScroll({
  boardScrollRef, bottomTrackRef, scrollRafRef, boardInnerRef,
  setFixedBoardScrollbarStyle, scrollbarThumbPercentRef, setBoardScrollWidth,
  setBoardViewportWidth, viewMode, loading, cols
}: ReturnType<typeof useTaskBoardState> & ReturnType<typeof useTaskQueries>) {

  // Прямое обновление позиции thumb без перерисовки React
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
      setFixedBoardScrollbarStyle((prev) => (prev.display === 'none' ? prev : { ...prev, display: 'none' }));
      return;
    }

    const contentWidth = inner.scrollWidth;
    const viewportWidth = board.clientWidth;
    const rect = board.getBoundingClientRect();
    // Horizontal overflow prevents CSS sticky from following the document.
    const top = document.querySelector('.app-content-shift > header')?.getBoundingClientRect().bottom ?? 0;
    const offset = Math.max(0, Math.min(top - rect.top, inner.offsetHeight - 52));
    // Updating an inherited property on the board invalidates every card on scroll.
    const transform = 'translateY(' + offset + 'px)';
    for (const heading of inner.querySelectorAll<HTMLElement>('.kc-heading')) {
      if (heading.style.transform !== transform) heading.style.transform = transform;
    }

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

  useEffect(() => {
    if (viewMode !== 'kanban' || loading || !cols.length) {
      setFixedBoardScrollbarStyle((prev) => ({
        ...prev,
        display: 'none',
      }));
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
  }, [viewMode, loading, cols.length, syncBoardScrollbarMetrics]);

  return {
    handleBoardScroll,
  };
}
