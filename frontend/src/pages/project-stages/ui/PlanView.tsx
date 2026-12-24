import { Route } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { ProjectStageResponse as Stage } from '@/entities/types';
import { parseDate } from '../lib/helpers';
import { EmptyState } from './EmptyState';

export function period(stage: Stage) {
  const start = parseDate(stage.planned_start);
  const end = parseDate(stage.planned_end);
  const date = (d: Date) => d.toLocaleDateString('ru', {day:'numeric', month:'short', year:'numeric'});
  if (!start) return end ? 'До ' + date(end) : 'Сроки не указаны';
  if (!end) return 'С ' + date(start);
  return start.toLocaleDateString('ru', {day:'numeric', month:'short',
    year:start.getFullYear() === end.getFullYear() ? undefined : 'numeric'}) + ' — ' + date(end);
}

export function NoStages({onCreate}: {onCreate:()=>void}) {
  return <EmptyState icon={Route} title="С чего начнётся проект?"
    description="Добавьте первый этап и укажите ожидаемый результат."
    action={<ActionButton onClick={onCreate}>Создать первый этап</ActionButton>}/>;
}
