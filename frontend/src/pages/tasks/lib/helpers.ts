import type { TaskStatus } from '@/entities/types';
import { COL_ORDER, ST_LABEL } from '../model/config';
import { type TaskViewItem } from '../model/types';
import { apiErr } from './taskUtils';

const DRAG_TRANSITIONS = (from: TaskStatus): TaskStatus[] =>
  COL_ORDER.filter((status) => status !== from);

export function statusErr(err: any, task: TaskViewItem, to: TaskStatus) {
  const raw = apiErr(err);
  const lw = raw.toLowerCase();

  if (to === 'todo' && (!task.assignee_id || lw.includes('assignee'))) {
    return { title: 'Нужен исполнитель', description: 'Назначьте исполнителя перед переводом задачи в «Готово к выполнению».' };
  }
  if (to === 'in_progress' && (!task.assignee_id || lw.includes('assignee'))) {
    return { title: 'Нужен исполнитель', description: 'Назначьте исполнителя перед переводом задачи в работу.' };
  }
  if (lw.includes('transition') || lw.includes('cannot')) {
    return { title: 'Переход недоступен', description: `Из «${ST_LABEL[task.status]}» нельзя перейти в «${ST_LABEL[to]}».` };
  }
  return { title: `Ошибка перевода в «${ST_LABEL[to]}»`, description: raw };
}
