import { DateField } from '@/shared/ui/DateField';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, X, Save, Milestone, ListChecks,
  Loader2, CalendarDays } from 'lucide-react';
import { ResponsibleField } from './ResponsibleField';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type StagePayload, type StageForm } from '../model/types';
import { stageToForm, emptyForm, formToPayload, parseDate, countWorkdays } from '../lib/helpers';
import { SectionCard } from './SectionCard';
import { labelCls, inputCls } from '../model/config';

/* ═══════════════════════════════════════════════════════════════
   STAGE FORM — CREATE / EDIT
   ═══════════════════════════════════════════════════════════════ */
export function StageFormView({
  stage,
  partialSave,
  nextOrder,
  users,
  saving,
  onSave,
  onCancel,
}: {
  stage?: ProjectStageResponse;
  partialSave?: boolean;
  nextOrder: number;
  users: UsersMap;
  saving: boolean;
  onSave: (payload: StagePayload) => Promise<void>;
  onCancel: () => void;
}) {
  const editing = !!stage;
  const [form, setForm] = useState<StageForm>(
    () => {
      const initial = stage ? stageToForm(stage) : emptyForm(nextOrder);
      return initial.completion_criteria.length ? initial : { ...initial, completion_criteria: [''] };
    },
  );

  

  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = <K extends keyof StageForm>(key: K, value: StageForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: '', ...(key === 'planned_start' ? { planned_end: '' } : {}) }));
  };

  const updateCriterion = (index: number, value: string) => {
    setForm(prev => ({
      ...prev,
      completion_criteria: prev.completion_criteria.map((item, i) => i === index ? value : item),
    }));
  };

  const addCriterion = () => {
    setForm(prev => ({
      ...prev,
      completion_criteria: [...prev.completion_criteria, ''],
    }));
  };

  const removeCriterion = (index: number) => {
    setForm(prev => ({
      ...prev,
      completion_criteria: prev.completion_criteria.filter((_, i) => i !== index),
    }));
  };

  const validate = () => {
    const next: Record<string, string> = {};

    if (!form.name.trim()) next.name = 'Укажите название этапа';

    if (!Number.isInteger(Number(form.order)) || Number(form.order) < 1) {
      next.order = 'Номер должен быть положительным целым числом';
    }

    if (form.planned_start && form.planned_end && form.planned_end < form.planned_start) {
      next.planned_end = 'Дата окончания не может быть раньше начала';
    }

   

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (saving || !validate()) return;
    try { await onSave(formToPayload(form)); } catch { /* The model reports the error. */ }
  };

  const start = parseDate(form.planned_start);
  const end = parseDate(form.planned_end);
  const days = start && end && start <= end ? countWorkdays(start,end) : null;

  return (
    <motion.div className="st-form st-stack" initial={{opacity:0,y:5}} animate={{opacity:1,y:0}}>
      <h1>{editing ? 'Редактирование этапа' : 'Новый этап'}</h1>
      {partialSave && <p role="alert" className="st-retry">Этап уже создан. Проверьте ответственного и критерии приёмки и нажмите «Сохранить» ещё раз.</p>}
      <div className="st-layout">
        <div className="st-stack">
          <SectionCard title="Об этапе" icon={Milestone}>
            <div className="st-body st-fields">
              <div className="st-name-order">
                <label>Название этапа <em>*</em>
                  <input aria-label="Название этапа" aria-invalid={!!errors.name} value={form.name}
                    onChange={event => update('name', event.target.value)}
                    placeholder="Например, Согласование макетов" className={inputCls}/>
                  {errors.name && <span role="alert">{errors.name}</span>}
                </label>
                <label>Номер
                  <input type="number" aria-label="Порядковый номер" min={1} value={form.order}
                    onChange={event => update('order', event.target.value)} className={inputCls}/>
                  {errors.order && <span role="alert">{errors.order}</span>}
                </label>
              </div>
              <label>Описание
                <textarea value={form.description} rows={4} className={inputCls}
                  onChange={event => update('description', event.target.value)} placeholder="Какой результат ожидается?"/>
              </label>
            </div>
          </SectionCard>
          <SectionCard title="Критерии приёмки" icon={ListChecks}>
            <div className="st-body st-conditions">
              {form.completion_criteria.map((criterion, index) => (
                <div key={index}>
                  <span className="st-index">{index + 1}</span>
                  <input value={criterion} aria-label={'Критерий ' + (index + 1)}
                    placeholder={index ? 'Ещё одно условие' : 'Например, заказчик утвердил макеты'}
                    onChange={event => updateCriterion(index, event.target.value)}
                    onKeyDown={event => {
                      if (event.key !== 'Enter' || !criterion.trim()) return;
                      event.preventDefault();
                      const row = event.currentTarget.parentElement;
                      if (!row?.nextElementSibling?.querySelector('input')) addCriterion();
                      requestAnimationFrame(() => row?.nextElementSibling?.querySelector('input')?.focus());
                    }} className={inputCls}/>
                  <button disabled={form.completion_criteria.length === 1 && !criterion}
                    onClick={() => form.completion_criteria.length === 1 ? updateCriterion(0, '') : removeCriterion(index)}
                    aria-label={'Удалить критерий ' + (index + 1)}><X size={17}/></button>
                </div>
              ))}
              <button onClick={addCriterion} className="st-secondary"><Plus size={16}/>Добавить критерий</button>
            </div>
          </SectionCard>
        </div>
        <aside>
          <SectionCard title="План работы" icon={CalendarDays}>
            <div className="st-body st-fields">
              <div>
                <span className={labelCls}>Ответственный</span>
                <ResponsibleField users={users} value={form.responsible_id} busy={saving}
                  onChange={id => update('responsible_id', id)}/>
              </div>
              <div><span className={labelCls}>Начало этапа</span>
                <DateField label="Начало этапа" value={form.planned_start} onChange={date => update('planned_start',date)}/>
              </div>
              <div><span className={labelCls}>Окончание этапа</span>
                <DateField label="Окончание этапа" min={form.planned_start || undefined} value={form.planned_end} onChange={date => update('planned_end',date)}/>
                {errors.planned_end && <p role="alert">{errors.planned_end}</p>}
              </div>
              {days != null && <div>
                <strong>{days} раб. дн. · {days*8} ч</strong>
                <small className="block">По 8 часов в будни, без учёта праздников.</small>
              </div>}
            </div>
          </SectionCard>
        </aside>
      </div>
      <div className="section-actions st-form-actions">
        <button type="button" onClick={onCancel} disabled={saving}>Отмена</button>
        <ActionButton variant={editing ? 'save' : 'default'} onClick={submit} disabled={saving}>
          {saving ? <Loader2 className="animate-spin" size={17}/> : editing ? <Save size={17}/> : <Plus size={17}/>}
          {saving ? 'Сохранение…' : editing ? 'Сохранить' : 'Создать этап'}
        </ActionButton>
      </div>
    </motion.div>
  );
}
