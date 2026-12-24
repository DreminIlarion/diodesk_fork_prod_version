import { queryOptions } from '@tanstack/react-query';
import { tasksApi } from '@/entities/api/client';

const waiting: Array<() => void> = [];
let activeRequests = 0;

async function loadProgress(id: string, signal: AbortSignal) {
  // Share three slots between catalog cards and the detail page.
  if (activeRequests < 3) activeRequests++;
  else await new Promise<void>(resolve => waiting.push(resolve));
  try {
    signal.throwIfAborted();
    const { columns, total_tasks } = await tasksApi.getKanban(
      { type: 'project', project_id: id }, { size: 1 }, signal,
    );
    return {
      total: total_tasks,
      done: columns.find(c => c.status === 'done')?.tasks.total_items ?? 0,
      active: columns.reduce((count, column) =>
        ['blocked', 'cancelled', 'done'].includes(column.status)
          ? count : count + column.tasks.total_items, 0),
    };
  } finally {
    const next = waiting.shift();
    if (next) next();
    else activeRequests--;
  }
}

export function progressOptions(id: string) {
  return queryOptions({
    queryKey: ['projects', 'progress', id],
    queryFn: ({ signal }) => loadProgress(id, signal),
  });
}
