import './taskPriority.css';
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

export function PriBadge({ p }: { p: TaskPriority }) {
  return <span className="task-priority" data-priority={p} title="Приоритет">{PRI_LABEL[p]}</span>;
}

export function ComplexityBadge({ v }: { v: number }) {
  return (
    <span className="text-xs tabular-nums text-[var(--text-secondary)]" title="Сложность">
      {v} SP
    </span>
  );
}
