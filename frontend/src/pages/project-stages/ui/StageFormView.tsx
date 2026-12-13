import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, X, Check, Save, Milestone, Target, ListChecks, FileText, Settings2,
  Info, Loader2, CalendarDays, CircleDot } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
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
    await onSave(formToPayload(form));
  };

  const userOptions = useMemo(
    () => Object.values(users).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ru')),
    [users],
  );

  const completedFields = [
    !!form.name.trim(),
    !!form.planned_start && !!form.planned_end,
    !!form.description.trim(),
    form.completion_criteria.some(c => c.trim()),
  ];

  const completedCount = completedFields.filter(Boolean).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onCancel}
            className="w-11 h-11 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--hover-2)] transition-colors"
            title="Назад">
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              {editing ? 'Редактирование этапа' : 'Новый этап'}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {editing ? stage.name : 'Планирование нового этапа проекта'}
            </p>
          </div>
        </div>

        <ActionButton onClick={submit} disabled={saving} className="px-5 py-3 text-sm font-semibold">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Сохранение...' : editing ? 'Сохранить изменения' : 'Создать этап'}
        </ActionButton>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_330px] gap-6 items-start">

        {/* MAIN */}
        <div className="space-y-6">

          {/* GENERAL */}
          <SectionCard title="Основная информация" description="Название, порядок и ответственный" icon={Milestone}>
            <div className="p-6 space-y-5">

              <div>
                <label className={labelCls}>Название этапа <span className="text-[var(--accent)]">*</span></label>
                <input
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
                    type="number" min={1}
                    value={form.order}
                    onChange={e => update('order', e.target.value)}
                    className={inputCls}
                  />
                  {errors.order && <p className="mt-2 text-xs text-red-500">{errors.order}</p>}
                </div>

                <div>
                  <label className={labelCls}>Ответственный</label>
                  <Select
                    value={form.responsible_id || '__none__'}
                    onValueChange={value => update('responsible_id', value === '__none__' ? '' : value)}
                  >
                    <SelectTrigger className={`${inputCls} h-[46px]`}>
                      <SelectValue placeholder="Выберите сотрудника" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Не назначен</SelectItem>
                      {userOptions.map(user => (
                        <SelectItem key={user.id} value={user.id}>{user.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {editing && (
                <div className="flex items-start gap-3 rounded-xl bg-[var(--hover-2)] p-4">
                  <Info className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                  <p className="text-xs leading-6 text-[var(--text-muted)]">
                    Статус этапа изменяется на странице просмотра. Это позволяет корректно фиксировать даты начала, приостановки и завершения.
                  </p>
                </div>
              )}
            </div>
          </SectionCard>

          {/* PLANNING */}
          <SectionCard title="Планирование сроков" description="Плановые даты выполнения этапа" icon={CalendarDays}>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Плановое начало</label>
                  <input type="date" value={form.planned_start}
                    onChange={e => update('planned_start', e.target.value)} className={inputCls} />
                </div>

                <div>
                  <label className={labelCls}>Плановое окончание</label>
                  <input type="date" min={form.planned_start || undefined}
                    value={form.planned_end}
                    onChange={e => update('planned_end', e.target.value)} className={inputCls} />
                  {errors.planned_end && <p className="mt-2 text-xs text-red-500">{errors.planned_end}</p>}
                </div>
              </div>

                                  {(() => {
                const s = parseDate(form.planned_start);
                const e = parseDate(form.planned_end);
                const workdays = s && e ? countWorkdays(s, e) : null;
                const hours = workdays != null ? workdays * 8 : null;

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Рабочих дней</label>
                      <input
                        type="text"
                        readOnly
                        value={workdays != null ? `${workdays} дн.` : '—'}
                        className={`${inputCls} cursor-not-allowed opacity-70`}
                        tabIndex={-1}
                      />
                      <p className="mt-2 text-xs text-[var(--text-muted)]">
                        Считается по датам: только пн–пт (праздники не учитываются).
                      </p>
                    </div>

                    <div>
                      <label className={labelCls}>Рабочих часов</label>
                      <input
                        type="text"
                        readOnly
                        value={hours != null ? `${hours} ч` : '—'}
                        className={`${inputCls} cursor-not-allowed opacity-70`}
                        tabIndex={-1}
                      />
                      <p className="mt-2 text-xs text-[var(--text-muted)]">
                        Из расчёта 8 часов в рабочем дне.
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          </SectionCard>

          {/* DESCRIPTION */}
          <SectionCard title="Описание этапа" description="Цели, задачи и ожидаемые результаты" icon={FileText}>
            <div className="p-6">
              <textarea
                value={form.description}
                onChange={e => update('description', e.target.value)}
                placeholder="Опишите, что необходимо выполнить в рамках этого этапа..."
                rows={7}
                className={`${inputCls} resize-y min-h-[180px] leading-7`}
              />
            </div>
          </SectionCard>

          {/* CRITERIA */}
          <SectionCard
            title="Критерии приёмки"
            description="Условия, необходимые для завершения этапа"
            icon={ListChecks}
            action={
              <button onClick={addCriterion}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--hover-2)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <Plus className="w-4 h-4" /> Добавить
              </button>
            }
          >
            <div className="p-6 space-y-3">
              {!form.completion_criteria.length ? (
                <div className="py-8 text-center rounded-xl border border-dashed border-[var(--border-color)]">
                  <Target className="w-7 h-7 mx-auto text-[var(--text-disabled)]" />
                  <p className="mt-3 text-sm text-[var(--text-muted)]">Критерии пока не добавлены</p>
                  <button onClick={addCriterion} className="mt-3 text-sm font-medium text-[var(--accent)]">
                    Добавить первый критерий
                  </button>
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
                      placeholder="Условие завершения этапа"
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

        {/* SIDEBAR */}
        <aside className="space-y-5 xl:sticky xl:top-5">

          <SectionCard title={editing ? 'Редактирование' : 'Создание этапа'} icon={Settings2}>
            <div className="p-5 space-y-5">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-[var(--text-secondary)]">Заполнение</span>
                  <span className="text-sm font-semibold text-[var(--text-primary)]">{completedCount}/4</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--hover-3)] overflow-hidden">
                  <div className="h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{ width: `${completedCount / 4 * 100}%` }} />
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { label: 'Название', ready: completedFields[0] },
                  { label: 'Плановые сроки', ready: completedFields[1] },
                  { label: 'Описание', ready: completedFields[2] },
                  { label: 'Критерии приёмки', ready: completedFields[3] },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${item.ready ? 'bg-emerald-500/15 text-emerald-500' : 'bg-[var(--hover-2)] text-[var(--text-muted)]'
                      }`}>
                      {item.ready ? <Check className="w-3.5 h-3.5" /> : <CircleDot className="w-3.5 h-3.5" />}
                    </div>
                    <span className="flex-1 text-sm text-[var(--text-secondary)]">{item.label}</span>
                    <span className={`text-xs ${item.ready ? 'text-emerald-500' : 'text-[var(--text-muted)]'}`}>
                      {item.ready ? 'Готово' : 'Не заполнено'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-5 border-t border-[var(--border-color)] space-y-3">
                <ActionButton onClick={submit} disabled={saving}
                  className="w-full px-5 py-3 text-sm font-semibold">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {saving ? 'Сохранение...' : editing ? 'Сохранить' : 'Создать этап'}
                </ActionButton>

                <button onClick={onCancel} disabled={saving}
                  className="w-full px-4 py-3 rounded-xl text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)]">
                  Отмена
                </button>
              </div>
            </div>
          </SectionCard>

          <div className="flex items-start gap-3 p-4 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)]">
            <Info className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
            <p className="text-xs leading-6 text-[var(--text-muted)]">
              После создания этапа можно назначить нескольких исполнителей и управлять выполнением.
            </p>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
