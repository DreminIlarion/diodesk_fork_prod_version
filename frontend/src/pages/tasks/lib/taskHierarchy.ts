import type { TaskViewColumn, TaskViewItem } from '../model/types';

export function canCreateSubtask(task: Pick<TaskViewItem, 'status'>) {
  return task.status !== 'done' && task.status !== 'cancelled';
}

export function parentIdOf(task: TaskViewItem) {
  return task.parentTaskId ?? task.parent_task_id;
}

// Only reference raw board items, never the enriched objects (which would form cycles).
export function withParentSummaries(columns: TaskViewColumn[]): TaskViewColumn[] {
  const byId = new Map<string, TaskViewItem>();
  const children = new Map<string, Set<string>>();
  for (const column of columns) {
    for (const task of column.tasks.items) {
      byId.set(task.id, task);
      const parent = parentIdOf(task);
      if (!parent) continue;
      if (!children.has(parent)) children.set(parent, new Set());
      children.get(parent)!.add(task.id);
    }
  }

  return columns.map(column => ({
    ...column,
    tasks: {
      ...column.tasks,
      items: column.tasks.items.map(task => {
        const id = parentIdOf(task);
        const parentSummary = id ? byId.get(id) : undefined;
        const subtasks = [...new Set([...(task.subtasks ?? []), ...(children.get(task.id) ?? [])])];
        if (!parentSummary && !subtasks.length) return task;
        const childSummaries = subtasks.flatMap(childId => byId.get(childId) ?? []);
        return { ...task, parentSummary, subtasks, childSummaries };
      }),
    },
  }));
}
