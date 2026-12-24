import type { InfiniteData, QueryKey } from '@tanstack/react-query';
import type { TaskKanbanResponse, TaskStatus } from '@/entities/types';
import type { TaskViewColumn, TaskViewItem } from './types';
import { COL_ORDER } from './config';

export type BoardData = InfiniteData<TaskKanbanResponse>;
export type BoardMove = {
  boardKey: QueryKey;
  task: TaskViewItem;
  to: TaskStatus;
  run: () => Promise<TaskViewItem>;
};

export function columnsOf(data?: BoardData): TaskViewColumn[] {
  if (!data) return [];
  const result: TaskViewColumn[] = [];
  for (const status of COL_ORDER) {
    const batches = data.pages.flatMap(page => page.columns.filter(c => c.status === status));
    const first = batches[0];
    if (!first) continue;
    // A request for page N returns that page for every column.
    const items = new Map<string, TaskViewItem>();
    let meta = first.tasks;
    for (const batch of batches) {
      meta = batch.tasks;
      for (const item of meta.items) items.set(item.id, item);
      if (!meta.has_next) break;
    }
    result.push({ ...first, tasks: { ...meta, items: Array.from(items.values()) } });
  }
  return result;
}

export function moveCard(columns: TaskViewColumn[], task: TaskViewItem, to: TaskStatus) {
  const source = columns.find(c => c.tasks.items.some(item => item.id === task.id));
  if (!source || source.status === to || !columns.some(c => c.status === to)) return columns;
  return columns.map(column => {
    const incoming = column.status === to;
    if (!incoming && column !== source) return column;
    const { tasks } = column;
    const items = tasks.items.filter(item => item.id !== task.id);
    if (incoming) items.unshift({ ...task, status: to });
    const total = Math.max(0, tasks.total_items + (incoming ? 1 : -1));
    const pages = Math.ceil(total / tasks.size);
    return { ...column, tasks: { ...tasks, items, total_items: total, total_pages: pages,
      has_next: items.length < total } };
  });
}
