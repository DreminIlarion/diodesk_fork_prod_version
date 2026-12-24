import React from 'react';
import type { TaskKanbanItem, TaskKanbanColumn, TaskStatus, SimpleUser, CounterpartyCustomer } from '@/entities/types';

/* ───────────────── types ───────────────── */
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

export type AttachmentPreviewItem = {
  name: string;
  url: string;
  size?: number | null;
  mimeType?: string | null;
  extension?: string;
  isImage: boolean;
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

export type CtxMode = 'my' | 'internal' | 'project' | 'assignee' | 'ticket';

export type ViewMode =
  | 'kanban'
  | 'list'
  | 'analytics';

export type CompleteIntent = { task: TaskViewItem; mode: 'status_done' | 'review_done' };

export type AssignIntent = { task: TaskViewItem; targetStatus: 'todo' | 'in_progress' };

export type LastMove = {
  taskId: string;
  number: string;
  title: string;
  from: TaskStatus;
  to: TaskStatus;
};

/* ───────────────── dropdown primitives ───────────────── */
export interface DDOpt { isMe?: boolean; value: string; label: string; sublabel?: string; icon?: React.ReactNode; dotColor?: string; }

/* ───────────────── task card ───────────────── */
export interface TCardProps {
  visible: TaskStatus[];
  task: TaskViewItem;
  umap: Map<string, SimpleUser | CounterpartyCustomer>;
  dragging: boolean;
  highlighted: boolean;
  onDS: (id: string, f: TaskStatus) => void;
  onDE: () => void;
  onView: (t: TaskViewItem) => void;
  onMove: (id: string, from: TaskStatus, to: TaskStatus) => void;
  onCreateSubtask: (parent: TaskViewItem) => void;
}
