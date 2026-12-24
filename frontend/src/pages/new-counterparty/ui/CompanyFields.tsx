import { singleLine } from '@/shared/lib/displayText';
import { Building2, Check } from 'lucide-react';
import type { useNewCounterpartyModel } from '../model/useNewCounterpartyModel';
import { SectionHeader } from './SectionHeader';
import { labelCls, COUNTERPARTY_TYPES } from '../model/config';
import { inputCls } from '../lib/helpers';
import { Hint } from './Hint';
import { SuccessHint } from './SuccessHint';

export function CompanyFields({ model }: { model: ReturnType<typeof useNewCounterpartyModel> }) {
  const {
    formData, handleTypeChange, clearErrors, setFormData, innLength, innValidation,
    kppValidation, okpoValidation
  } = model;

  return (
    <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] overflow-hidden">
      <SectionHeader
        icon={
          <Building2 className="w-5 h-5" />
        }
        title="Основные данные"
        description="Тип организации и реквизиты"
      />

      <div className="p-6 space-y-6">

        {/* TYPE */}
        <div>
          <label className={labelCls}>
            Тип контрагента
          </label>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {COUNTERPARTY_TYPES.map(
              (type) => {
                const selected =
                  formData.counterparty_type ===
                  type.value;

                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() =>
                      handleTypeChange(
                        type.value,
                      )
                    }
                    className={`
                      relative
                      p-4 rounded-xl
                      border text-left
                      transition-colors
                      ${selected
                        ? 'border-[var(--accent)]/50 bg-[var(--accent)]/[0.05]'
                        : 'border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--hover-2)]'
                      }
                    `}
                  >
                    {selected && (
                      <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[var(--accent)] flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" />
                      </span>
                    )}

                    <div
                      className={
                        selected
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-primary)]/35'
                      }
                    >
                      {type.icon}
                    </div>

                    <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                      {type.label}
                    </p>

                    <p className="mt-1 text-xs text-[var(--text-primary)]/35">
                      {type.desc}
                    </p>
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* NAME */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>
              Краткое название
              <span className="text-[var(--accent)] ml-1">
                *
              </span>
            </label>

            <input maxLength={255}
              value={formData.name}
              onChange={(event) => {
                clearErrors();

                setFormData((prev) => ({
                  ...prev,
                  name:
                    singleLine(event.target.value),
                }));
              }}
              placeholder="Например, ДИО Консалт"
              className={inputCls()}
            />
          </div>

          <div>
            <label className={labelCls}>
              Полное наименование
              <span className="text-[var(--accent)] ml-1">
                *
              </span>
            </label>

            <input maxLength={255}
              value={
                formData.legal_name
              }
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  legal_name:
                    singleLine(event.target.value),
                }))
              }
              placeholder={
                formData.counterparty_type ===
                  'Юридическое лицо'
                  ? 'ООО «Ромашка»'
                  : 'Полное ФИО'
              }
              className={inputCls()}
            />
          </div>
        </div>

        {/* REQUISITES */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className={labelCls}>
              ИНН
              <span className="text-[var(--accent)] ml-1">
                *
              </span>
            </label>

            <input
              value={formData.inn}
              inputMode="numeric"
              maxLength={innLength}
              onChange={(event) => {
                const value =
                  event.target.value
                    .replace(/\D/g, '')
                    .slice(
                      0,
                      innLength,
                    );

                setFormData(
                  (prev) => ({
                    ...prev,
                    inn: value,
                  }),
                );
              }}
              placeholder={`${innLength} цифр`}
              className={inputCls(
                !!formData.inn &&
                !innValidation.valid,
              )}
            />

            {!!formData.inn &&
              !innValidation.valid && (
                <Hint>
                  {innValidation.message}
                </Hint>
              )}

            {innValidation.valid && (
              <SuccessHint>
                ИНН корректен
              </SuccessHint>
            )}
          </div>

          {formData.counterparty_type ===
            'Юридическое лицо' && (
              <div className="md:col-span-4">
                <label
                  className={labelCls}
                >
                  КПП
                  <span className="text-[var(--accent)] ml-1">
                    *
                  </span>
                </label>

                <input
                  value={formData.kpp}
                  inputMode="numeric"
                  maxLength={9}
                  onChange={(event) =>
                    setFormData(
                      (prev) => ({
                        ...prev,
                        kpp:
                          event.target.value
                            .replace(
                              /\D/g,
                              '',
                            )
                            .slice(0, 9),
                      }),
                    )
                  }
                  placeholder="9 цифр"
                  className={inputCls(
                    !!formData.kpp &&
                    !kppValidation.valid,
                  )}
                />

                {!!formData.kpp &&
                  !kppValidation.valid && (
                    <Hint>
                      {
                        kppValidation.message
                      }
                    </Hint>
                  )}
              </div>
            )}

          <div
            className={
              formData.counterparty_type ===
                'Юридическое лицо'
                ? 'md:col-span-3'
                : 'md:col-span-4'
            }
          >
            <label className={labelCls}>
              ОКПО
              <span className="ml-1 text-xs font-normal text-[var(--text-primary)]/30">
                необяз.
              </span>
            </label>

            <input
              value={formData.okpo}
              inputMode="numeric"
              maxLength={10}
              onChange={(event) =>
                setFormData(
                  (prev) => ({
                    ...prev,
                    okpo:
                      event.target.value
                        .replace(
                          /\D/g,
                          '',
                        )
                        .slice(0, 10),
                  }),
                )
              }
              placeholder="8 или 10 цифр"
              className={inputCls(
                !!formData.okpo &&
                !okpoValidation.valid,
              )}
            />

            {!!formData.okpo &&
              !okpoValidation.valid && (
                <Hint>
                  {okpoValidation.message}
                </Hint>
              )}
          </div>
        </div>
      </div>
    </section>
  );
}
