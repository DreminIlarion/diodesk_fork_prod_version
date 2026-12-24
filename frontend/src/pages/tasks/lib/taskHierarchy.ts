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

export function taskTree(items: TaskViewItem[], folded: Set<string>) {
  const byId = new Map(items.map(item => [item.id, item]));
  const branches = new Map<string, TaskViewItem[]>();
  const parents = new Map<string, string>();
  for (const task of items) {
    const parent = parentIdOf(task);
    if (parent) parents.set(task.id, parent);
  }
  for (const task of items) {
    for (const id of task.subtasks ?? []) if (!parents.has(id)) parents.set(id, task.id);
  }
  const roots: TaskViewItem[] = [];
  for (const task of byId.values()) {
    const parent = parents.get(task.id);
    if (!parent || !byId.has(parent) || parent === task.id) roots.push(task);
    else {
      if (!branches.has(parent)) branches.set(parent, []);
      branches.get(parent)!.push(task);
    }
  }
  const rows: { task: TaskViewItem; depth: number; count: number; guides: boolean[] }[] = [];
  const seen = new Set<string>();
  function visit(task: TaskViewItem, depth: number, hidden: boolean, guides: boolean[] = []) {
    if (seen.has(task.id)) return;
    seen.add(task.id);
    const children = branches.get(task.id) ?? [];
    if (!hidden) rows.push({task, depth, count: children.length, guides});
    children.forEach((child,i)=>visit(child, depth + 1, hidden || folded.has(task.id),
      [...guides.slice(-4),i<children.length-1]));
  }
  roots.sort((a,b) => Number(branches.has(b.id)) - Number(branches.has(a.id)));
  for (const root of roots) visit(root, 0, false);
  // Keep even malformed cycles visible once, without reintroducing folded descendants.
  for (const item of byId.values()) if (!seen.has(item.id)) visit(item, 0, false);
  return { rows, branches };
}
