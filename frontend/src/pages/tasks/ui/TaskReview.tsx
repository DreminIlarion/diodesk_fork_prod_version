import { ActionButton } from '@/shared/ui/ActionButton';
import { useRef, useState } from 'react';
import { CheckCircle2, ClipboardCheck, FlaskConical, RotateCcw, X } from 'lucide-react';
import { tasksApi } from '@/entities/api/client';
import type { useDetailModel } from '../model/useDetailModel';
import { finishTask } from '../model/taskActions';
import { apiErr, fmtHours } from '../lib/taskUtils';

const decisions = [
  { id: 'done', icon: CheckCircle2, label: 'Принять и завершить', hint: 'Задача перейдёт в «Выполнено».' },
  { id: 'to_fix', icon: RotateCcw, label: 'Вернуть на доработку', hint: 'Исполнителю нужно внести исправления.' },
  { id: 'to_test', icon: FlaskConical, label: 'Передать на тестирование', hint: 'Задача останется открытой для тестирования.' },
] as const;

export function TaskReview({ model }: { model: ReturnType<typeof useDetailModel> }) {
  const { t, act, busy, attachments, canReview, users } = model;
  const dialog = useRef<HTMLDialogElement>(null);
  const [choice, choose] = useState<typeof decisions[number]>();
  const [hours, setHours] = useState('');
  const [error, setError] = useState('');
  const actual = Number(hours.replace(',', '.'));
  const valid = choice && (choice.id !== 'done' || !hours.trim() || /^\d+([.,]\d+)?$/.test(hours.trim()) && Number.isFinite(actual));
  if (!canReview) {
    const reviewer = users.find(u => u.id === t.reviewer_id);
    return <div className="review-strip"><ClipboardCheck size={20}/>
      <strong>На проверке</strong><span>Проверяет {reviewer?.full_name || reviewer?.username || 'назначенный сотрудник'}</span>
    </div>;
  }

  function jump(id: string) {
    const section = document.getElementById(id);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start' });
  }

  function confirm() {
    if (!choice || !valid || busy) return;
    setError('');
    void act('rv', async () => {
      try {
        if (choice.id === 'done') await finishTask({ task: t, mode: 'review_done' }, hours.trim() ? actual : null);
        else await tasksApi.review(t.id, { decision: choice.id });
        dialog.current?.close();
      } catch (e) {
        setError(apiErr(e));
        throw e;
      }
    }, choice.id === 'done' ? 'Задача принята и завершена' :
       choice.id === 'to_fix' ? 'Задача возвращена на доработку' : 'Задача передана на тестирование');
  }

  return <>
    <section className="review-strip review-sticky" aria-label="Проверка задачи">
      <strong><ClipboardCheck size={20}/>Вы проверяющий</strong>
      <nav aria-label="Материалы задачи">
        <button type="button" onClick={() => jump('task-description')}>Описание</button>
        {!!attachments.length && <button type="button" onClick={() => jump('task-files')}>Вложения · {attachments.length}</button>}
      </nav>
      <ActionButton type="button" className="review-submit" disabled={!!busy} onClick={() => {
        choose(undefined);
        setError('');
        setHours('');
        dialog.current?.showModal();
      }}>Принять решение</ActionButton>
    </section>
    <dialog ref={dialog} className="review-dialog" aria-labelledby="review-title"
      onCancel={e => { if (busy) e.preventDefault(); }}>
      <form onSubmit={e => { e.preventDefault(); confirm(); }}>
        <header>
          <h2 id="review-title">Решение по проверке</h2>
          <button type="button" aria-label="Закрыть" disabled={!!busy} onClick={() => dialog.current?.close()}><X size={20}/></button>
        </header>
        <div className="review-body">
          <p className="line-clamp-2" title={t.title}>#{t.number} · {t.title}</p>
          <fieldset disabled={!!busy}>
            <legend>Выберите результат проверки</legend>
            {decisions.map(item => <label key={item.id}>
              <item.icon size={20}/>
              <span><strong>{item.label}</strong><small>{item.hint}</small></span>
              <input type="radio" name="decision" checked={choice === item} onChange={() => {
                choose(item);
                setError('');
              }}/>
            </label>)}
          </fieldset>
        </div>
        <div className="review-confirm">
          {choice?.id === 'done' && <label className="review-hours">
            Фактические часы
            <input inputMode="decimal" disabled={!!busy} value={hours} placeholder="Оставить учтённое время"
              onChange={e => setHours(e.target.value)}/>
            <small>Учтено · {fmtHours(t.actual_hours ?? 0)} · План · {fmtHours(t.estimated_hours)}</small>
          </label>}
          {error && <p role="alert">{error}</p>}
        </div>
        <footer>
          <button type="button" disabled={!!busy} onClick={() => dialog.current?.close()}>Отмена</button>
          <ActionButton className="review-submit" type="submit" disabled={!valid || !!busy}>
            {busy ? 'Сохранение…' : choice?.label ?? 'Подтвердить'}
          </ActionButton>
        </footer>
      </form>
    </dialog>
  </>;
}
