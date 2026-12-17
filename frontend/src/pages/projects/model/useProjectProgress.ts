import { useEffect, useState } from 'react';
import { tasksApi } from '@/entities/api/client';
import type { Project } from '@/entities/types';

type Counts = { done: number; total: number };

export function useProjectProgress(projects: Project[], enabled: boolean) {
  const [counts, setCounts] = useState<Record<string, Counts | null>>({});

  useEffect(() => {
    if (!enabled || !projects.length) return;
    let cancelled = false;
    let index = 0;
    // The board totals cover every page. Fetch the minimum page size with bounded concurrency.
    async function worker() {
      while (!cancelled && index < projects.length) {
        const { id } = projects[index++];
        let result: Counts | null = null;
        try {
          const board = await tasksApi.getKanban({ type: 'project', project_id: id }, { size: 1 });
          result = {
            total: board.total_tasks,
            done: board.columns.find((c) => c.status === 'done')?.tasks.total_items ?? 0,
          };
        } catch {
          // A project may be visible even when its task board isn't.
        }
        if (!cancelled) setCounts((prev) => ({ ...prev, [id]: result }));
      }
    }

    const timer = setTimeout(() => {
      for (let n = 0; n < Math.min(3, projects.length); n++) void worker();
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [projects, enabled]);

  return counts;
}
