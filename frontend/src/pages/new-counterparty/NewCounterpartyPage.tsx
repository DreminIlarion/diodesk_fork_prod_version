import { ArrowLeft, Phone, UserCircle, Package, AlertCircle, ChevronDown } from 'lucide-react';
import { useNewCounterpartyModel } from './model/useNewCounterpartyModel';
import { CompanyFields } from './ui/CompanyFields';
import { SectionHeader } from './ui/SectionHeader';
import { labelCls } from './model/config';
import { inputCls } from './lib/helpers';
import { Hint } from './ui/Hint';
import { EmailInput } from './ui/EmailInput';
import { ContactFields } from './ui/ContactFields';
import { BranchFields } from './ui/BranchFields';
import { ProductFields } from './ui/ProductFields';
import { FormSummary } from './ui/FormSummary';

/* ═══════════════════════════════════════════════════════════════════
   PAGE
   ═══════════════════════════════════════════════════════════════════ */
export default function NewCounterpartyPage() {
  const model = useNewCounterpartyModel();
  const {
    navigate, generalError, fieldErrors, formData, setFormData, companyPhone,
    toggleContacts, contactPersons, includeContacts, setIncludeProducts, linkedProducts,
    includeProducts
  } = model;

  return (
    <div className="w-full max-w-[1500px] mx-auto px-1 md:px-3 pb-16">

      {/* HEADER */}
      <div className="flex items-center gap-4 mb-7">
        <button
          type="button"
          onClick={() =>
            navigate('/counterparties')
          }
          className="
            p-2.5 rounded-xl
            border border-[var(--border-color)]
            bg-[var(--hover-1)]
            hover:bg-[var(--hover-2)]
            text-[var(--text-primary)]/50
            hover:text-[var(--text-primary)]
            transition-colors
          "
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Новый контрагент
          </h1>

          <p className="mt-1 text-sm text-[var(--text-primary)]/40">
            Основные данные обязательны,
            остальные можно добавить при
            необходимости
          </p>
        </div>
      </div>

      {/* ERROR */}
      {generalError && (
        <div className="mb-6 p-4 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/30 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[var(--accent)] mt-0.5 shrink-0" />

          <div>
            <p className="text-sm font-medium text-[var(--accent)]">
              {generalError}
            </p>

            {fieldErrors.map(
              (error, index) => (
                <p
                  key={index}
                  className="mt-1 text-xs text-[var(--accent)]/70"
                >
                  {error.message}
                </p>
              ),
            )}
          </div>
        </div>
      )}

      {/* MAIN LAYOUT */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">

        {/* LEFT */}
        <div className="space-y-5">

          {/* ===================================================
              BASIC
          =================================================== */}
          <CompanyFields model={model} />

          {/* ===================================================
              COMPANY CONTACTS
          =================================================== */}
          <section className="desk-surface rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] overflow-hidden">
            <SectionHeader
              icon={
                <Phone className="w-5 h-5" />
              }
              title="Контакты компании"
              description="Основные способы связи"
            />

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>
                    Телефон
                    
                  </label>

                  <input
                    type="tel"
                    value={
                      companyPhone.display
                    }
                    onChange={
                      companyPhone.handleChange
                    }
                    onKeyDown={
                      companyPhone.handleKeyDown
                    }
                    placeholder="+7 (___) ___-__-__"
                    className={inputCls(
                      !companyPhone.isEmpty &&
                      !companyPhone.isComplete,
                    )}
                  />

                  {!companyPhone.isEmpty &&
                    !companyPhone.isComplete && (
                      <Hint>
                        Введите полный номер
                      </Hint>
                    )}
                </div>

                <div>
                  <label className={labelCls}>
                    Email
                    <span className="ml-1 text-xs font-normal text-[var(--text-primary)]/30">
                      необяз.
                    </span>
                  </label>

                  <EmailInput
                    value={formData.email}
                    onChange={(value) =>
                      setFormData(
                        (prev) => ({
                          ...prev,
                          email: value,
                        }),
                      )
                    }
                    placeholder="info@company.ru"
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Адрес
                  <span className="ml-1 text-xs font-normal text-[var(--text-primary)]/30">
                    необяз.
                  </span>
                </label>

                <textarea
                  value={formData.address}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      address:
                        event.target.value,
                    }))
                  }
                  placeholder="г. Москва, ул. Примерная, д. 1"
                  rows={2}
                  className={`${inputCls()} resize-none`}
                />
              </div>
            </div>
          </section>

          {/* ===================================================
              ADDITIONAL
          =================================================== */}
          <section className="desk-surface rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] overflow-hidden">
            <div className="px-6 py-5 border-b border-[var(--border-color)]">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Дополнительно
              </h2>

              <p className="mt-1 text-xs text-[var(--text-primary)]/35">
                Можно заполнить сейчас или
                добавить после создания
              </p>
            </div>

            {/* CONTACTS ROW */}
            <button
              type="button"
              onClick={toggleContacts}
              className="w-full px-6 py-4 flex items-center gap-4 text-left hover:bg-[var(--hover-2)] transition-colors border-b border-[var(--border-color)]"
            >
              <UserCircle className="w-5 h-5 text-[var(--text-primary)]/35 shrink-0" />

              <div className="flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Контактные лица
                </p>

                <p className="text-xs text-[var(--text-primary)]/35">
                  Ответственные сотрудники
                </p>
              </div>

              <span className="hidden sm:block text-xs text-[var(--text-primary)]/35">
                {contactPersons.length
                  ? `${contactPersons.length} добавлено`
                  : 'Не добавлены'}
              </span>

              <ChevronDown
                className={`w-4 h-4 text-[var(--text-primary)]/35 transition-transform ${includeContacts
                    ? 'rotate-180'
                    : ''
                  }`}
              />
            </button>

            {includeContacts && (
              <ContactFields model={model} />
            )}

            {/* BRANCH ROW */}
            {formData.counterparty_type ===
              'Юридическое лицо' && (
                <BranchFields model={model} />
              )}

            {/* PRODUCTS ROW */}
            <button
              type="button"
              onClick={() =>
                setIncludeProducts(
                  (value) => !value,
                )
              }
              className="w-full px-6 py-4 flex items-center gap-4 text-left hover:bg-[var(--hover-2)] transition-colors"
            >
              <Package className="w-5 h-5 text-[var(--text-primary)]/35" />

              <div className="flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Продукты
                </p>

                <p className="text-xs text-[var(--text-primary)]/35">
                  ПО и оборудование
                </p>
              </div>

              <span className="hidden sm:block text-xs text-[var(--text-primary)]/35">
                {linkedProducts.length
                  ? `${linkedProducts.length} привязано`
                  : 'Не привязаны'}
              </span>

              <ChevronDown
                className={`w-4 h-4 text-[var(--text-primary)]/35 transition-transform ${includeProducts
                    ? 'rotate-180'
                    : ''
                  }`}
              />
            </button>

            {includeProducts && (
              <ProductFields model={model} />
            )}
          </section>
        </div>

        {/* =====================================================
            RIGHT SIDEBAR
        ===================================================== */}
        <FormSummary model={model} />
      </div>
    </div>
  );
}
