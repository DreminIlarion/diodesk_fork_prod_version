import { Flag } from 'lucide-react';
import type { TaskPriority } from '@/entities/types';
import { ini } from '../lib/taskUtils';
import { PRI_LABEL } from '../model/config';

export function Ava({ name, url, sz = 'sm' }: { name?: string | null; url?: string | null; sz?: 'xs' | 'sm' }) {
  const size = sz === 'xs' ? 'size-5 text-[10px]' : 'size-8 text-sm';
  if (url) return <img src={url} alt="" className={`${size} rounded-full object-cover shrink-0`} />;
  return (
    <div aria-hidden className={`${size} rounded-full bg-[var(--hover-3)] flex items-center justify-center font-bold text-[var(--text-secondary)] shrink-0 select-none`}>
      {ini(name)}
    </div>
  );
}

const priorityTone: Record<TaskPriority, string> = {
  low: 'bg-[var(--hover-2)] text-[var(--text-secondary)]',
  medium: 'bg-[var(--hover-3)] text-[var(--text-primary)]',
  high: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  critical: 'bg-red-500/15 text-red-800 dark:text-red-300',
};

export function PriBadge({ p }: { p: TaskPriority }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${priorityTone[p]}`} title="Приоритет">
      <Flag className={`size-3 ${p === 'high' || p === 'critical' ? 'fill-current' : ''}`} />{PRI_LABEL[p]}
    </span>
  );
}

export function ComplexityBadge({ v }: { v: number }) {
  return (
    <span className="text-xs tabular-nums text-[var(--text-secondary)]" title="Сложность">
      {v} SP
    </span>
  );
}
