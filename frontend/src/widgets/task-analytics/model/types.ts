import type { TaskKanbanContext, TaskKanbanItem, TaskPriority } from '@/entities/types';

export type AnalyticsTask = TaskKanbanItem & {
  description?: string | null;

  estimated_hours?:
  | number
  | string
  | null;

  actual_hours?:
  | number
  | string
  | null;

  due_date?: string | null;

  started_at?: string | null;
  completed_at?: string | null;
  working_since?: string | null;
};

export interface TaskAnalyticsProps {
  context: TaskKanbanContext;
  priorities?: TaskPriority[];
  overdueOnly?: boolean;
  onTaskOpen?: (
    task: AnalyticsTask,
  ) => void;
}
