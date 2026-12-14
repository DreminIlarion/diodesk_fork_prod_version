import { DateField } from '@/shared/ui/DateField';
import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, X, Save, Milestone, ListChecks, User,
  Loader2, CalendarDays } from 'lucide-react';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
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
  nextOrder,
  users,
  saving,
  onSave,
  onCancel,
}: {
  stage?: ProjectStageResponse;
  nextOrder: number;
  users: UsersMap;
  saving: boolean;
  onSave: (payload: StagePayload) => Promise<void>;
  onCancel: () => void;
}) {
  const editing = !!stage;
  const [form, setForm] = useState<StageForm>(() =>
    stage ? stageToForm(stage) : emptyForm(nextOrder),
  );

  

  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = <K extends keyof StageForm>(key: K, value: StageForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: '' }));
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

  const userOptions = useMemo(
    () => Object.values(users).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ru')),
    [users],
  );

  const start = parseDate(form.planned_start);
  const end = parseDate(form.planned_end);
  const days = start && end && start <= end ? countWorkdays(start,end) : null;

  return (
    <motion.div className="st-form st-stack" initial={{opacity:0,y:5}} animate={{opacity:1,y:0}}>
      <h1>{editing ? 'Редактирование этапа' : 'Новый этап'}</h1>
      <div className="st-layout">
        <div className="st-stack">
          <SectionCard title="Основная информация" icon={Milestone}>
            <div className="p-6 space-y-4">
              <div>
                <label className={labelCls}>Название этапа <span className="text-[var(--accent)]">*</span></label>
                <input aria-label="Название этапа" aria-invalid={!!errors.name}
                  value={form.name}
                  onChange={e => update('name', e.target.value)}
                  placeholder="Например, разработка и тестирование"
                  className={`${inputCls} ${errors.name ? 'border-red-500' : ''}`}
                />
                {errors.name && <p className="mt-2 text-xs text-red-500">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Порядковый номер</label>
                  <input
                    type="number" aria-label="Порядковый номер" min={1}
                    value={form.order}
                    onChange={e => update('order', e.target.value)}
                    className={inputCls}
                  />
                  {errors.order && <p className="mt-2 text-xs text-red-500">{errors.order}</p>}
                </div>

                <div>
                  <label className={labelCls}>Ответственный</label>
                  <FilterDropdown label="Не назначен" placeholder="Не назначен" searchable
                    icon={<User size={16}/>} value={form.responsible_id}
                    onChange={id => update('responsible_id',id)}
                    options={userOptions.map(u => ({value:u.id,label:u.full_name,sublabel:u.email ?? undefined}))}/>
                </div>
              </div>
              <label className={labelCls} htmlFor="stage-description">Описание этапа</label>
              <textarea id="stage-description" value={form.description} rows={4} className={inputCls}
                onChange={e => update('description',e.target.value)} placeholder="Что нужно сделать и какой результат ожидается?"/>
            </div>
          </SectionCard>

          <SectionCard
            title="Критерии приёмки"
            description="Условия, необходимые для завершения этапа"
            icon={ListChecks}
            action={
              <button onClick={addCriterion}
                className="st-secondary">
                <Plus className="w-4 h-4" /> Добавить
              </button>
            }
          >
            <div className="p-6 space-y-3">
              {!form.completion_criteria.length ? (
                <div className="py-5 text-center rounded-xl border border-dashed border-[var(--border-color)]">
                  <p className="text-sm text-[var(--text-secondary)]">Укажите, как проверить результат этапа</p>
                </div>
              ) : (
                form.completion_criteria.map((criterion, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[var(--hover-2)] flex items-center justify-center text-xs font-semibold text-[var(--text-muted)] shrink-0">
                      {index + 1}
                    </span>
                    <input
                      value={criterion}
                      onChange={e => updateCriterion(index, e.target.value)}
                      aria-label={'Критерий ' + (index + 1)} placeholder="Условие завершения этапа"
                      className={`${inputCls} flex-1`}
                    />
                    <button onClick={() => removeCriterion(index)}
                      className="p-2.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                      title="Удалить критерий">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </SectionCard>
        </div>

        <aside className="st-stack">
          <SectionCard title="Плановые сроки" icon={CalendarDays}>
            <div className="st-body space-y-4">
              <div><span className={labelCls}>Начало</span>
                <DateField label="Начало этапа" value={form.planned_start} onChange={date => update('planned_start',date)}/>
              </div>
              <div><span className={labelCls}>Окончание</span>
                <DateField label="Окончание этапа" min={form.planned_start || undefined} value={form.planned_end} onChange={date => update('planned_end',date)}/>
                {errors.planned_end && <p role="alert" className="text-sm text-[var(--st-red)]">{errors.planned_end}</p>}
              </div>
              {days != null && <strong className="block">{days} раб. дн. · {days*8} ч</strong>}
              <small className="block">Расчёт по будням, по 8 часов в день без учёта праздников.</small>
            </div>
          </SectionCard>
          <div className="st-controls">
            <ActionButton variant={editing ? 'save' : 'default'} onClick={submit} disabled={saving}>
              {saving ? <Loader2 className="animate-spin" size={17}/> : editing ? <Save size={17}/> : <Plus size={17}/>}
              {saving ? 'Сохранение…' : editing ? 'Сохранить' : 'Создать этап'}
            </ActionButton>
            <button className="st-secondary" onClick={onCancel} disabled={saving}>Отмена</button>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
