import { useEffect, useState } from 'react';
import { tasksApi } from '@/entities/api/client';
import type { TaskBrief } from '@/entities/types';

export function useTaskLinks(taskId: string, load: typeof tasksApi.getSubtasks) {
  const [items, setItems] = useState<TaskBrief[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    load(taskId, page, 10).then(result => {
      if (!active) return;
      setItems(prev => page === 1 ? result.items : [...prev, ...result.items]);
      setTotal(result.total_items);
      setHasNext(result.has_next);
    }).catch(() => {
      if (active) setFailed(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [taskId, page, load, revision]);

  function reload() {
    setPage(1);
    setRevision(n => n + 1);
  }

  return {
    items, total, loading, failed, hasNext, reload,
    more: () => setPage(n => n + 1),
    retry: () => setRevision(n => n + 1),
  };
}
