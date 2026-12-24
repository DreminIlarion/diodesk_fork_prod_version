import { Save, Loader2, Check, AlertCircle } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { useNewCounterpartyModel } from '../model/useNewCounterpartyModel';

export function FormSummary({ model }: { model: ReturnType<typeof useNewCounterpartyModel> }) {
  const {
    formData, isMainValid, companyContactsValid, contactPersons, branches,
    linkedProducts, duplicates, handleSubmit, isLoading, isFormValid, navigate
  } = model;

  return (
    <aside className="xl:sticky xl:top-5 space-y-4">

      <div className="work-panel">
        <p className="work-muted">{formData.counterparty_type}</p>
        <strong className="block text-lg break-words my-2">{formData.name || 'Новый контрагент'}</strong>
        <p className="work-muted break-words">{formData.legal_name}</p>
        {formData.inn && <p className="mt-2">ИНН {formData.inn}</p>}
        {formData.kpp && <p>КПП {formData.kpp}</p>}
        {model.includeProducts && linkedProducts.some(p=>!p.serial_number.trim()) && <p className="work-error mt-3">Заполните серийные номера продуктов.</p>}
      </div>
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-color)]">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Создание контрагента
          </p>

          <p className="mt-1 text-xs text-[var(--text-primary)]/35 truncate">
            {formData.name ||
              'Новый контрагент'}
          </p>
        </div>

        <div className="p-5 space-y-4">
          {/* Main */}
          <div className="flex items-center gap-3">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center ${isMainValid
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-[var(--hover-2)] text-[var(--text-primary)]/30'
                }`}
            >
              {isMainValid ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                '1'
              )}
            </span>

            <span className="flex-1 text-sm text-[var(--text-primary)]">
              Основные данные
            </span>

            <span
              className={`text-xs ${isMainValid
                  ? 'text-emerald-500'
                  : 'text-[var(--text-primary)]/30'
                }`}
            >
              {isMainValid
                ? 'Готово'
                : 'Заполните'}
            </span>
          </div>

          {/* Contacts */}
          <div className="flex items-center gap-3">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center ${companyContactsValid
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-[var(--hover-2)] text-[var(--text-primary)]/30'
                }`}
            >
              {companyContactsValid ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                '2'
              )}
            </span>

            <span className="flex-1 text-sm text-[var(--text-primary)]">
              Контакты
            </span>

            <span
              className={`text-xs ${companyContactsValid
                  ? 'text-emerald-500'
                  : 'text-[var(--text-primary)]/30'
                }`}
            >
              {companyContactsValid
                ? 'Готово'
                : 'Заполните'}
            </span>
          </div>

          <div className="pt-4 border-t border-[var(--border-color)] space-y-3">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-primary)]/40">
                Контактные лица
              </span>
              <span className="text-[var(--text-primary)]/65">
                {(model.includeContacts && contactPersons.length) ||
                  '—'}
              </span>
            </div>

            {formData.counterparty_type ===
              'Юридическое лицо' && (
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-primary)]/40">
                    Подразделения
                  </span>
                  <span className="text-[var(--text-primary)]/65">
                    {(model.includeBranches && branches.length) ||
                      '—'}
                  </span>
                </div>
              )}

            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-primary)]/40">
                Продукты
              </span>
              <span className="text-[var(--text-primary)]/65">
                {(model.includeProducts && linkedProducts.length) ||
                  '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* DUPLICATES */}
      {duplicates.length > 0 && (
        <div className="p-4 rounded-xl border border-amber-500/25 bg-amber-500/[0.06]">
          <div className="flex gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />

            <div>
              <p className="text-sm font-medium text-amber-400">
                Повторяющиеся email
              </p>

              {duplicates.map(
                (duplicate) => (
                  <p
                    key={
                      duplicate.email
                    }
                    className="mt-1 text-xs text-amber-400/65"
                  >
                    {duplicate.email}
                  </p>
                ),
              )}
            </div>
          </div>
        </div>
      )}

      {/* ACTION */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] p-4">
        <ActionButton
          type="button"
          onClick={handleSubmit}
          disabled={
            isLoading ||
            !isFormValid
          } className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Создаём...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Создать контрагента
            </>
          )}
        </ActionButton>

        {!isFormValid && (
          <p className="mt-3 text-center text-xs text-[var(--text-primary)]/30">
            Заполните обязательные поля
          </p>
        )}

        <button
          type="button"
          onClick={() =>
            navigate('/counterparties')
          }
          disabled={isLoading}
          className="w-full mt-2 px-4 py-2.5 rounded-xl text-xs font-medium text-[var(--text-primary)]/40 hover:text-[var(--text-primary)] hover:bg-[var(--hover-2)] transition-colors"
        >
          Отмена
        </button>
      </div>
    </aside>
  );
}
