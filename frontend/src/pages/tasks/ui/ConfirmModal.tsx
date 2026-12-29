import { TaskHoursSummary } from './TaskHoursSummary';
import { taskStaff, canReviewTask } from '@/entities/session/model/taskAccess';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useEffect, useState } from 'react';
import { ArrowDown, Check, Loader2, UserCheck, X } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { useTasksModel } from '../model/useTasksModel';
import type { MoveIntent } from '../model/useTaskTransitions';
import { needsAssignee } from '../model/moveRoute';
import { CM, ST_LABEL } from '../model/config';
import { SelectDD } from './SelectDD';

export function ConfirmModal({ intent, model }: { intent: MoveIntent; model: ReturnType<typeof useTasksModel> }) {
  const { task, steps, undo } = intent;
  const { umap, step, submitMove, cancelMove, visibleStatuses } = model;
  const [aid, setAid] = useState(task.assignee_id ?? '');
  const actorId = useAuthStore(s => s.user?.id);
  const [rid, setRid] = useState('');
  const [hours, setHours] = useState('');
  const to = steps[steps.length - 1];
  const assign = (!task.assignee_id || task.status === 'cancelled') && needsAssignee(task.status, steps);
  const review = to === 'to_review';
  const decision = task.status === 'to_review' && steps.length === 1 && !undo
    ? ({done:'Принять и завершить', to_fix:'Вернуть на доработку', to_test:'Передать на тестирование'} as Record<string,string>)[to]
    : undefined;
  const complete = to === 'done';
  const options = Array.from(umap.values()).filter(taskStaff).map(u => ({
    reviewer:canReviewTask(u), value:u.id, label:u.full_name || u.username || u.email, sublabel:u.email,
  }));
  const reviewers = options.filter(u => u.reviewer && u.value !== aid && u.value !== actorId);
  const valid = (!assign || options.some(o=>o.value===aid)) && (!review || reviewers.some(o=>o.value===rid)) &&
    (!complete || !hours.trim() || (/^\d+([.]\d+)?$/.test(hours.trim()) && Number.isFinite(Number(hours)) && Number(hours) >= 0));
  const pending = step ? steps.indexOf(step) : -1;
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[data-menu="portal"]')) cancelMove();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [cancelMove]);

  return (
    <div className="fixed inset-0 z-[110] grid place-items-center bg-black/50 p-3 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) cancelMove(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="move-title" data-filter-panel
        style={{ backgroundColor: 'var(--bg-primary)' }} className="w-full max-w-[470px] max-h-[92dvh] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-5 text-[var(--text-primary)] shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="move-title" className="text-xl font-semibold">{decision ? 'Подтвердить решение?' : undo ? 'Вернуть статус?' : 'Переместить задачу?'}</h2>
          <button autoFocus disabled={!!step} aria-label="Закрыть" onClick={cancelMove} className="p-2 rounded-lg hover:bg-[var(--hover-2)]"><X size={18}/></button>
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">#{task.number}</p>
        <p className="mt-1 font-medium break-words line-clamp-3" title={task.title}>{task.title}</p>
        <div className="my-4 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] p-3">
          {steps.length > 1 && <div role="status" className="mb-3 text-sm font-medium">
            {step ? 'Переход ' + (pending + 1) + ' из ' + steps.length + ' · ' + ST_LABEL[step] : 'Последовательных переходов · ' + steps.length}
            <div className="mt-2 flex gap-1">{steps.map((s,i)=><div key={s} className={'h-1 flex-1 rounded-full '+(i < pending ? 'bg-emerald-500' : s === step ? 'animate-pulse bg-[var(--accent)]' : 'bg-[var(--border-color)]')}/>)}</div>
          </div>}
          <ol>
          {[task.status, ...steps].map((status,i) => (
            <li key={status}>
              {i > 0 && <ArrowDown className="ml-2 text-[var(--text-muted)]" size={14}/>}
              <div className={'flex items-center gap-3 rounded-lg px-2 py-2 text-sm '+(status===step || status===to ? 'bg-[var(--bg-card)] shadow-sm' : '')}>
                <span className={'mx-0.5 size-2.5 shrink-0 rounded-full '+CM[status].dot}/>
                <span className={status === to ? 'font-bold' : ''}>{ST_LABEL[status]}</span>
                <span className="ml-auto shrink-0 rounded-md bg-[var(--hover-2)] px-2 py-1 text-xs text-[var(--text-secondary)]">
                  {step && i <= pending ? <Check size={16}/> : status === step ? <Loader2 className="animate-spin" size={16}/> :
                    i === 0 ? 'Сейчас' : !visibleStatuses.includes(status) ? 'Скрыт на доске' : status === to ? 'Цель' : 'Этап'}
                </span>
              </div>
            </li>
          ))}
        </ol></div>
        <div className="space-y-3 text-sm text-[var(--text-secondary)]">
          {steps.length > 1 && <p>Каждый переход запишется в историю. При ошибке задача останется на последнем пройденном шаге.</p>}
          {!visibleStatuses.includes(to) && <p>Целевая колонка скрыта фильтром. Задача исчезнет с доски.</p>}
          {(to === 'cancelled' || (task.status === 'todo' && to === 'backlog')) && <p>Исполнитель и проверяющий будут сняты.</p>}
          {undo && <p>Возврат меняет статус. История переходов и учтённое время сохранятся.</p>}
          {assign && <div>
            <p className="mb-1.5">Исполнитель</p>
            <SelectDD value={aid} onChange={v => {setAid(v); setRid('');}} options={options}
              placeholder="Выберите исполнителя" icon={UserCheck} searchable disabled={!!step}/>
          </div>}
          {review && <div>
            <p className="mb-1.5">Проверяющий · кроме вас и исполнителя</p>
            <SelectDD value={rid} onChange={setRid} options={reviewers}
              placeholder={reviewers.length ? 'Выберите проверяющего' : 'Нет доступных проверяющих'} icon={UserCheck} searchable disabled={!!step || !reviewers.length}/>
          </div>}
          {(complete || to === 'in_progress') && <TaskHoursSummary task={task}
            adjustment={complete && hours.trim() && valid ? Number(hours) : null}/>}
          {complete && <label className="block">Скорректировать ранее учтённые часы · необязательно
            <input inputMode="decimal" value={hours.replace('.', ',')} disabled={!!step}
              onChange={e => setHours(e.target.value.replace(",", "."))} className="mt-1.5 w-full px-3" placeholder="Рассчитать автоматически"/>
            <small className="block mt-1">Оставьте пустым для автоматического расчёта. Таймер прибавится отдельно.</small>
          </label>}
        </div>
        <div className="sticky bottom-0 mt-5 flex flex-wrap items-center justify-end gap-3 bg-[var(--bg-primary)] py-2">
          <button onClick={cancelMove} disabled={!!step} className="px-3 py-2 rounded-xl hover:bg-[var(--hover-2)]">Отмена</button>
          <ActionButton type="button" disabled={!valid || !!step}
            onClick={() => submitMove({assignee:aid, reviewer:rid, hours:complete && hours.trim() ? Number(hours) : null})}>
            {step ? 'Шаг ' + (pending+1) + ' из ' + steps.length : undo ? 'Вернуть статус' :
              decision || (complete ? 'Завершить' : steps.length > 1 ? 'Пройти все шаги' : 'Переместить')}
          </ActionButton>
        </div>
      </section>
    </div>
  );
}
