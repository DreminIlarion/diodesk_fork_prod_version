import { Check, ChevronRight, Route } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { ProjectStageResponse as Stage } from '@/entities/types';
import type { UsersMap } from '../model/types';
import { effectiveStatus, parseDate, shortName, sortStages } from '../lib/helpers';
export function period(stage: Stage) {
  const start = parseDate(stage.planned_start);
  const end = parseDate(stage.planned_end);
  const date = (d: Date) => d.toLocaleDateString('ru', {day:'numeric', month:'short', year:'numeric'});
  if (!start) return end ? 'До ' + date(end) : 'Сроки не указаны';
  if (!end) return 'С ' + date(start);
  return start.toLocaleDateString('ru', {day:'numeric', month:'short',
    year:start.getFullYear() === end.getFullYear() ? undefined : 'numeric'}) + ' — ' + date(end);
}
import { EmptyState } from './EmptyState';
import { STATUS } from '../model/config';

type Props = {
  stages: Stage[];
  users: UsersMap;
  onOpen: (stage: Stage) => void;
  total: number;
  onCreate: () => void;
};

export function PlanView({stages, users, onOpen, total, onCreate}: Props) {
  if (!stages.length) return <EmptyState icon={Route} title="С чего начнётся проект?"
    description="Добавьте первый этап и укажите ожидаемый результат."
    action={<ActionButton onClick={onCreate}>Создать первый этап</ActionButton>}/>;

  const groups = new Map<number, Stage[]>();
  for (const stage of sortStages(stages)) {
    const group = groups.get(stage.execution_order);
    if (group) group.push(stage);
    else groups.set(stage.execution_order,[stage]);
  }
  const done = stages.filter(s=>s.status==='completed').length;
  return <section className="phase-plan" aria-label="План проекта">
    <p>{total!==stages.length && <>Найдено {stages.length} из {total} · </>}Завершено {done} из {stages.length} · В работе {stages.filter(s=>s.status==='active').length}</p>
    <ol>
      {Array.from(groups, ([order, group]) => {
        const complete = group.every(s=>s.status==='completed');
        return <li key={order} data-live={group.some(s=>s.status==='active')} data-done={complete}>
          <span className="phase-node">{complete ? <Check size={18}/> : order}</span>
          <div>
            {group.length>1 && <small>Параллельные этапы</small>}
            {group.map(s=>{
              const owner = users[s.responsible_id ?? ''];
              return <button key={s.id} data-status={s.status} onClick={()=>onOpen(s)}>
                <span><strong>{s.name}</strong>
                  <small>{period(s)}{owner && ' · '+shortName(owner.full_name)}</small>
                </span>
                <span className="phase-state">{STATUS[s.status].label}
                  {effectiveStatus(s)==='overdue' && <small>Просрочен</small>}
                </span>
                <ChevronRight size={18}/>
              </button>;
            })}
          </div>
        </li>;
      })}
    </ol>
  </section>;
}
