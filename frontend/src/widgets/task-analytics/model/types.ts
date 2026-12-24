import type { SimpleUser, CounterpartyCustomer, TaskKanbanItem } from '@/entities/types';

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
  users: Map<string, SimpleUser | CounterpartyCustomer>;
  tasks: AnalyticsTask[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  load: () => void;
  onTaskOpen?: (
    task: AnalyticsTask,
  ) => void;
}
