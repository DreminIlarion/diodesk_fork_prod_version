import React from 'react';
import type { TaskStatus, SimpleUser, CounterpartyCustomer } from '@/entities/types';

/* ───────────────── types ───────────────── */
export type AttachmentPreviewItem = {
  name: string;
  url: string;
  size?: number | null;
  mimeType?: string | null;
  extension?: string;
  isImage: boolean;
};

export type { TaskViewItem, TaskViewColumn, TaskTag, TaskAttachment } from '@/entities/task/view';
import type { TaskViewItem } from '@/entities/task/view';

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
