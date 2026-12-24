import { tasksApi } from '@/entities/api/client';
import type { AssignIntent, CompleteIntent } from './types';

export async function assignAndMove({ task, targetStatus }: AssignIntent, assigneeId: string) {
  await tasksApi.assign(task.id, { assignee_id: assigneeId });
  await tasksApi.changeStatus(task.id, targetStatus);
}

export async function finishTask({ task, mode }: CompleteIntent, actualHours: number | null) {
  if (actualHours !== null) await tasksApi.update(task.id, { actual_hours: actualHours });
  if (mode === 'review_done') {
    await tasksApi.review(task.id, { decision: 'done' });
  } else {
    await tasksApi.changeStatus(task.id, 'done');
  }
}
