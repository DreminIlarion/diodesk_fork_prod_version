import { useEffect, useRef, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { progressOptions } from '@/entities/project/progress';
import type { Project } from '@/entities/types';

export function useProjectProgress(projects: Project[], enabled: boolean) {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const observe = typeof IntersectionObserver !== 'undefined';
  useEffect(() => {
    if (!enabled || !observe || !root.current) return;
    const observer = new IntersectionObserver(entries => {
      const ids = entries.filter(entry => entry.isIntersecting)
        .map(entry => (entry.target as HTMLElement).dataset.projectId!);
      if (ids.length) setSeen(previous => ids.every(id => previous.has(id))
        ? previous : new Set([...previous, ...ids]));
    }, { rootMargin: '40px' });
    root.current.querySelectorAll('[data-project-id]').forEach(tile => observer.observe(tile));
    return () => observer.disconnect();
  }, [projects, enabled, observe]);

  const visible = projects.filter(project => !observe || seen.has(project.id));
  const results = useQueries({
    queries: enabled ? visible.map(project => progressOptions(project.id)) : [],
  });
  const counts = Object.fromEntries(results.map((result, index) => [
    visible[index].id, result.data ?? (result.isError ? null : undefined),
  ]));
  return { root, counts };
}
