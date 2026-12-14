import type { TaskStatus } from '@/entities/types';

// Matches TaskWorkflow.resolve: explicit forward edges and automatic backward edges.
export const TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  backlog: ['todo', 'cancelled'],
  todo: ['backlog', 'in_progress', 'paused', 'cancelled'],
  in_progress: ['backlog', 'todo', 'paused', 'to_review', 'to_fix', 'to_test', 'done', 'cancelled'],
  paused: ['backlog', 'todo', 'in_progress', 'cancelled'],
  blocked: ['backlog', 'todo', 'in_progress', 'paused', 'cancelled'],
  to_fix: ['backlog', 'todo', 'in_progress', 'paused', 'blocked', 'to_review', 'done', 'cancelled'],
  to_review: ['backlog', 'todo', 'in_progress', 'paused', 'blocked', 'to_fix', 'to_test', 'done', 'cancelled'],
  to_test: ['backlog', 'todo', 'in_progress', 'paused', 'blocked', 'to_fix', 'to_review', 'done', 'cancelled'],
  done: ['backlog', 'todo', 'in_progress', 'paused', 'blocked', 'to_fix', 'to_review', 'to_test'],
  cancelled: ['backlog', 'todo'],
};

// Never use review, cancellation, completion or a blocking status as a shortcut.
export function moveRoute(from: TaskStatus, to: TaskStatus, visible: TaskStatus[]): TaskStatus[] | null {
  if (from === to) return null;
  if (TRANSITIONS[from].includes(to)) return [to];
  if (!visible.includes(to) || from === 'cancelled') return null;
  const path: TaskStatus[] = [];
  let current = from;
  for (const step of ['todo', 'in_progress'] as const) {
    if (step === 'todo' && current !== 'backlog') continue;
    if (visible.includes(step) || !TRANSITIONS[current].includes(step)) return null;
    path.push(step);
    if (TRANSITIONS[step].includes(to)) return [...path, to];
    current = step;
  }
  return null;
}

export function needsAssignee(from: TaskStatus, steps: TaskStatus[]) {
  return (from === 'backlog' && steps[0] === 'todo') || steps.includes('in_progress');
}

// Returning a cancelled task clears its assignee. Reassign only after restoring TODO.
export function returnRoute(current: TaskStatus, previous: TaskStatus): TaskStatus[] | null {
  const direct = moveRoute(current, previous, [previous]);
  if (direct || current !== 'cancelled') return direct;
  const rest = moveRoute('todo', previous, [previous]);
  return rest && ['in_progress','paused','to_review','to_fix','to_test'].includes(previous)
    ? ['todo', ...rest] : null;
}
