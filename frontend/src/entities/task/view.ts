import type { TaskKanbanItem, TaskKanbanColumn } from '@/entities/types';
export type TaskTag = { name: string; color?: string | null };

export type TaskAttachment = {
  id?: string;
  file_name?: string | null;
  original_name?: string | null;
  original_filename?: string | null;
  filename?: string | null;
  name?: string | null;
  file_url?: string | null;
  url?: string | null;
  mime_type?: string | null;
  content_type?: string | null;
  size?: number | null;
  file_size?: number | null;
  size_bytes?: number | null;
  storage_key?: string | null;
};

export type TaskViewItem = TaskKanbanItem & {
  parentSummary?: TaskKanbanItem;
  childSummaries?: TaskKanbanItem[];
  description?: string | null;
  estimated_hours?: number | string | null;
  actual_hours?: number | string | null;
  started_at?: string | null;
  completed_at?: string | null;
  working_since?: string | null;
  reviewer_id?: string | null;
  ticket_number?: string | null;
  ticket_title?: string | null;
  project_name?: string | null;
  tags?: TaskTag[] | null;
  tag?: TaskTag[] | null;
  attachments?: TaskAttachment[] | null;
};

export type TaskViewColumn = Omit<TaskKanbanColumn, 'tasks'> & {
  tasks: Omit<TaskKanbanColumn['tasks'], 'items'> & { items: TaskViewItem[] };
};
