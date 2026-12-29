import { useEffect, useRef, useState, type RefObject } from 'react';

type Point = { x: number; y: number };
type Edge = { id: string; from: Point; to: Point; path: string };

function connect(parent: DOMRect, child: DOMRect, bounds: DOMRect, id: string): Edge {
  const sameColumn = Math.abs(parent.left - child.left) < 8;
  const direction = parent.left <= child.left ? 1 : -1;
  const from = {
    x: (direction === 1 ? parent.right : parent.left) - bounds.left,
    y: parent.top + parent.height / 2 - bounds.top,
  };
  const to = {
    x: (sameColumn || direction === -1 ? child.right : child.left) - bounds.left,
    y: child.top + child.height / 2 - bounds.top,
  };
  const bend = sameColumn ? 12 : direction * Math.max(16, Math.abs(to.x - from.x) / 2);
  const endBend = sameColumn ? bend : -bend;
  const path = `M${from.x} ${from.y} C${from.x + bend} ${from.y} ${to.x + endBend} ${to.y} ${to.x} ${to.y}`;
  return { id, from, to, path };
}

export function TaskConnections({ board }: { board: RefObject<HTMLDivElement | null> }) {
  const overlay = useRef<SVGSVGElement>(null);
  const [edges, setEdges] = useState<Edge[]>([]);

  useEffect(() => {
    const root = board.current;
    if (!root) return;
    let active: HTMLElement | null = null;
    let frame = 0;

    function clear() {
      if (!active) return;
      cancelAnimationFrame(frame);
      active = null;
      setEdges([]);
    }

    function draw() {
      if (!active || !overlay.current || !root) return;
      const bounds = overlay.current.getBoundingClientRect();
      const rect = active.getBoundingClientRect();
      const next: Edge[] = [];
      for (const card of root.querySelectorAll<HTMLElement>('[data-task-id]')) {
        const isParent = card.dataset.taskId === active.dataset.parentId;
        if (!isParent && card.dataset.parentId !== active.dataset.taskId) continue;
        const other = card.getBoundingClientRect();
        const column = card.parentElement!.getBoundingClientRect();
        const center = other.top + other.height / 2;
        if (center < column.top || center > column.bottom || other.right < bounds.left || other.left > bounds.right) continue;
        next.push(connect(isParent ? other : rect, isParent ? rect : other, bounds, card.dataset.taskId!));
      }
      setEdges(next);
    }

    function enter(event: Event) {
      const card = event.target instanceof Element ? event.target.closest('.kc-links')?.closest<HTMLElement>('[data-task-id]') ?? null : null;
      if (card === active) return;
      clear();
      active = card;
      if (active) frame = requestAnimationFrame(draw);
    }

    root.addEventListener('pointerover', enter);
    root.addEventListener('focusin', enter);
    root.addEventListener('pointerleave', clear);
    root.addEventListener('focusout', clear);
    root.addEventListener('dragstart', clear);
    root.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener('pointerover', enter);
      root.removeEventListener('focusin', enter);
      root.removeEventListener('pointerleave', clear);
      root.removeEventListener('focusout', clear);
      root.removeEventListener('dragstart', clear);
      root.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [board]);

  return (
    <svg ref={overlay} aria-hidden className="pointer-events-none absolute inset-0 z-[5] size-full text-[var(--text-secondary)]">
      {edges.map(({ id, from, to, path }) => (
        <g key={id}>
          <path d={path} fill="none" stroke="var(--bg-card)" strokeWidth="4" />
          <path d={path} fill="none" stroke="currentColor" strokeWidth="1.75" />
          <circle cx={from.x} cy={from.y} r="3.5" fill="var(--bg-card)" stroke="currentColor" strokeWidth="1.75" />
          <circle cx={to.x} cy={to.y} r="3.5" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}
