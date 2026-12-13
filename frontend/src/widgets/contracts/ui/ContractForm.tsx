import { AlertTriangle, CheckCircle2, Edit, Loader2, Plus, Trash2, X } from 'lucide-react';
import type { useContractsTabModel } from '../model/useContractsTabModel';
import { ContractSelect } from './ContractSelect';
import { CONTRACT_TYPES, CONTRACT_STATUSES, CONTRACT_PERIODS, CONTRACT_RATES_TYPES,
  CONTRACT_RATE_VALIDATION_ERROR, CONTRACT_RATES_MEASUREMENT } from '../model/config';
import { parseContractRate, isInvalidContractRate } from '../lib/helpers';

export function ContractForm({ model }: { model: ReturnType<typeof useContractsTabModel> }) {
  const {
    formRef, editingId, resetForm, saving, handleSave, formError, form, setForm,
    fieldCls, setRates, addRate, rates, removeRate, setRate, setFormError,
    rateValidationAttempted
  } = model;

  return (
    <div
      ref={formRef}
      className="scroll-mt-6 border-b border-[var(--border-color)] bg-[var(--hover-1)]"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--border-color)] px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
            {editingId ? <Edit size={17} /> : <Plus size={18} />}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              {editingId ? 'Редактирование' : 'Новый договор'}
            </p>
            <h3 className="mt-1 text-lg font-bold text-[var(--text-primary)]">
              {editingId ? 'Изменить условия договора' : 'Добавить договор'}
            </h3>
            <p className="mt-1 text-sm text-[var(--text-primary)]/45">
              Заполните основные данные и при необходимости добавьте ставки.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={resetForm}
          disabled={saving}
          aria-label="Закрыть форму"
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-[var(--text-primary)]/45 transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)] disabled:opacity-50"
        >
          <X size={18} />
        </button>
      </div>

      <form
        noValidate
        onSubmit={event => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <div className="space-y-4 p-4 sm:p-6">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent)]/10 px-4 py-3 text-sm text-[var(--accent)]"
            >
              <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Основные данные */}
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 sm:p-5">
            <div className="mb-4 flex items-start gap-3">
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--hover-2)] text-xs font-bold text-[var(--text-primary)]/50">
                1
              </span>
              <div>
                <h4 className="font-semibold text-[var(--text-primary)]">
                  Основные данные
                </h4>
                <p className="mt-0.5 text-sm text-[var(--text-primary)]/40">
                  Наименование, вид договора и сроки действия
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block min-w-0 md:col-span-2">
                <span className="text-sm text-[var(--text-primary)]/55">
                  Наименование
                  <span className="ml-1 text-[var(--accent)]">*</span>
                </span>
                <input
                  value={form.name}
                  onChange={event =>
                    setForm(current => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Например: Договор на 1С:ИТС №123"
                  className={fieldCls}
                />
              </label>

              <ContractSelect
                label="Вид договора"
                required
                value={form.type}
                onChange={type => {
                  setForm(current => ({ ...current, type }));
                  setRates(current =>
                    current.map(r => ({
                      ...r,
                      hours_its: type === 'ИТС' ? r.hours_its : null,
                      hours_subscription:
                        type === 'Сопровождение' ? r.hours_subscription : null,
                    })),
                  );
                }}
                options={CONTRACT_TYPES}
                placeholder="Выберите вид договора"
              />

              <ContractSelect
                label="Статус"
                required
                value={form.status}
                onChange={status => setForm(current => ({ ...current, status }))}
                options={CONTRACT_STATUSES}
                placeholder="Выберите статус"
              />

              <label className="block min-w-0">
                <span className="text-sm text-[var(--text-primary)]/55">
                  Дата начала
                  <span className="ml-1 text-[var(--accent)]">*</span>
                </span>
                <input
                  type="date"
                  value={form.date_start}
                  onChange={event =>
                    setForm(current => ({
                      ...current,
                      date_start: event.target.value,
                    }))
                  }
                  className={fieldCls}
                />
              </label>

              <label className="block min-w-0">
                <span className="text-sm text-[var(--text-primary)]/55">
                  Дата окончания
                </span>
                <input
                  type="date"
                  value={form.date_end}
                  onChange={event =>
                    setForm(current => ({
                      ...current,
                      date_end: event.target.value,
                    }))
                  }
                  className={fieldCls}
                />
              </label>

              <ContractSelect
                label="Период оплаты"
                value={form.period}
                onChange={period => setForm(current => ({ ...current, period }))}
                options={CONTRACT_PERIODS}
                placeholder="Выберите период оплаты"
              />

              <label className="block min-w-0">
                <span className="text-sm text-[var(--text-primary)]/55">
                  Сумма договора
                </span>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.sum}
                    onChange={event =>
                      setForm(current => ({
                        ...current,
                        sum: event.target.value,
                      }))
                    }
                    placeholder="120000"
                    className={`${fieldCls} pr-12`}
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-[var(--text-primary)]/35">
                    ₽
                  </span>
                </div>
              </label>
            </div>
          </section>

          {/* Ставки */}
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--hover-2)] text-xs font-bold text-[var(--text-primary)]/50">
                  2
                </span>
                <div>
                  <h4 className="font-semibold text-[var(--text-primary)]">
                    Ставки
                  </h4>
                  <p className="mt-0.5 text-sm text-[var(--text-primary)]/40">
                    Ставки необязательны — договор можно сохранить без них.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={addRate}
                className="inline-flex min-h-9 items-center justify-center gap-2 self-start rounded-lg border border-[var(--accent)]/20 bg-[var(--accent)]/10 px-3.5 py-2 text-sm font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/15 sm:self-auto"
              >
                <Plus size={15} />
                Добавить ставку
              </button>
            </div>

            {rates.length === 0 && (
              <div className="mb-3 flex items-start gap-3 rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--hover-1)] p-4">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--bg-card)] text-[var(--text-primary)]/45">
                  <Plus size={17} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]/75">
                    Ставки не добавлены
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]/40">
                    Это необязательный раздел. Если ставки нужны, добавьте их кнопкой выше.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {rates.map((rate, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)]"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--border-color)] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--hover-2)] text-xs font-semibold text-[var(--text-primary)]/55">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        Ставка
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeRate(index)}
                      title="Удалить ставку"
                      aria-label={`Удалить ставку ${index + 1}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/10"
                    >
                      <Trash2 size={14} />
                      Удалить
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
                    <ContractSelect
                      label="Вид ставки"
                      required
                      value={rate.type_rate}
                      onChange={value =>
                        setRate(index, {
                          type_rate: value,
                          hours_its: ['До превышения', 'После превышения'].includes(value)
                            ? rate.hours_its
                            : null,
                          hours_subscription: ['До превышения', 'После превышения'].includes(value)
                            ? rate.hours_subscription
                            : null,
                        })
                      }
                      options={CONTRACT_RATES_TYPES}
                      placeholder="Выберите вид ставки"
                    />

                    <label className="block min-w-0">
                      <span className="text-xs text-[var(--text-primary)]/45">
                        Размер ставки
                        <span className="ml-1 text-[var(--accent)]">*</span>
                      </span>

                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={Number.isFinite(rate.rate) ? rate.rate : ''}
                        onChange={event => {
                          setRate(index, {
                            rate: parseContractRate(event.target.value),
                          });

                          setFormError(current =>
                            current === CONTRACT_RATE_VALIDATION_ERROR ? null : current,
                          );
                        }}
                        placeholder="Введите сумму"
                        aria-invalid={
                          rateValidationAttempted && isInvalidContractRate(rate)
                        }
                        aria-describedby={
                          rateValidationAttempted && isInvalidContractRate(rate)
                            ? `contract-rate-error-${index}`
                            : undefined
                        }
                        className={`${fieldCls} ${
                          rateValidationAttempted && isInvalidContractRate(rate)
                            ? 'border-[var(--accent)]/50 focus:border-[var(--accent)]/60'
                            : ''
                        }`}
                      />

                      {rateValidationAttempted && isInvalidContractRate(rate) && (
                        <span
                          id={`contract-rate-error-${index}`}
                          className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--accent)]"
                        >
                          <AlertTriangle size={13} />
                          Укажите число от 0 и выше.
                        </span>
                      )}
                    </label>

                    <ContractSelect
                      label="Единица измерения"
                      required
                      value={rate.unit_measurement_rate}
                      onChange={value => setRate(index, { unit_measurement_rate: value })}
                      options={CONTRACT_RATES_MEASUREMENT}
                      placeholder="Выберите единицу"
                    />

                    {form.type === 'ИТС' &&
                      ['До превышения', 'После превышения'].includes(rate.type_rate.trim()) && (
                        <label className="block min-w-0">
                          <span className="text-xs text-[var(--text-primary)]/45">
                            Часы ИТС
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={rate.hours_its ?? ''}
                            onChange={event =>
                              setRate(index, {
                                hours_its:
                                  event.target.value === ''
                                    ? null
                                    : Number(event.target.value),
                              })
                            }
                            placeholder="Не указано"
                            className={fieldCls}
                          />
                        </label>
                      )}

                    {form.type === 'Сопровождение' &&
                      ['До превышения', 'После превышения'].includes(rate.type_rate.trim()) && (
                        <label className="block min-w-0">
                          <span className="text-xs text-[var(--text-primary)]/45">
                            Абонентские часы
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={rate.hours_subscription ?? ''}
                            onChange={event =>
                              setRate(index, {
                                hours_subscription:
                                  event.target.value === ''
                                    ? null
                                    : Number(event.target.value),
                              })
                            }
                            placeholder="Не указано"
                            className={fieldCls}
                          />
                        </label>
                      )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Кнопки формы */}
        <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-[var(--text-primary)]/40">
            Поля, отмеченные звёздочкой, обязательны.
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
              className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)]/70 transition-colors hover:bg-[var(--hover-2)] disabled:opacity-50 sm:flex-none"
            >
              Отмена
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <CheckCircle2 size={16} />
              )}
              {saving
                ? 'Сохранение…'
                : editingId
                  ? 'Сохранить изменения'
                  : 'Создать договор'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
