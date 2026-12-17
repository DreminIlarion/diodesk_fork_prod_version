import { Milestone } from 'lucide-react';

export function StageNumber({ order }: { order: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--hover-2)] font-mono text-xs font-semibold text-[var(--text-secondary)]">
      <Milestone className="w-3.5 h-3.5 text-[var(--text-muted)]" />
      {String(order).padStart(2, '0')}
    </span>
  );
}
