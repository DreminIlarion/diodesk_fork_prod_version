import { Mail, Send, Loader2, AlertCircle, CheckCircle2, Building2, Shield, UserPlus, Check } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { useInvitationsModel } from '../model/useInvitationsModel';
import { CounterpartyDropdown } from './CounterpartyDropdown';
import { ContactPersonPicker } from './ContactPersonPicker';

export function SendInvitationForm({ model }: { model: ReturnType<typeof useInvitationsModel> }) {
  const {
    success, error, email, setEmail, clientRoles, role, setRole, staffRoles,
    setCounterpartyId, needsCounterparty, counterpartyId, setContactPersonId,
    setContactPersons, setContactPersonsError, counterparties, contactPersonId,
    contactPersons, contactPersonsLoading, contactPersonsError, loadContactPersons,
    isFormValid, handleSend, sending
  } = model;

  return (
    <div className="bg-[var(--hover-1)] rounded-xl border border-[var(--border-color)]">

      {/* Header */}
      <div className="px-6 py-5 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center">
            <UserPlus className="w-5 h-5 text-[var(--accent)]" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Новое приглашение
            </h2>

            <p className="text-sm text-[var(--text-primary)]/40 mt-0.5">
              Заполните данные пользователя и выберите права доступа
            </p>
          </div>
        </div>
      </div>

      <div className="p-6">

        {/* Alerts */}
        {success && (
          <div className="mb-6 p-4 rounded-xl bg-[var(--success)]/8 border border-green-500/20 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[var(--success)] shrink-0" />

            <p className="text-sm text-[var(--success)]">
              Приглашение успешно отправлено
            </p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/15 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-[var(--accent)] shrink-0" />

            <p className="text-sm text-[var(--accent)]">
              {error}
            </p>
          </div>
        )}

        {/* =====================================================
          STEP 1
      ===================================================== */}
        <section>
          <div className="flex items-center gap-3 mb-4">
            <span
              className="
      w-7 h-7
      rounded-full
      bg-[var(--accent)]/10
      text-[var(--accent)]
      flex items-center justify-center
      text-xs font-bold
    "
            >
              1
            </span>

            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Получатель
              </h3>

              <p className="text-xs text-[var(--text-primary)]/35">
                На этот адрес будет отправлено приглашение
              </p>
            </div>
          </div>

          <div className="pl-0 sm:pl-10">
            <label className="block text-sm font-medium text-[var(--text-primary)]/60 mb-2">
              Email адрес
              <span className="text-[var(--accent)] ml-1">*</span>
            </label>

            <div className="relative">
              <Mail
                className="
        absolute left-4 top-1/2 -translate-y-1/2
        w-5 h-5
        text-[var(--text-primary)]/30
        pointer-events-none
      "
              />

              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="user@company.ru"
                className="
        w-full
        pl-12 pr-4 py-3.5
        bg-[var(--bg-card)]
        border border-[var(--border-color)]
        rounded-xl
        text-[var(--text-primary)]
        placeholder-[var(--text-muted)]
        focus:outline-none
        focus:border-[var(--accent)]/50
        focus:ring-2
        focus:ring-[var(--accent-ring)]
        text-base
        transition-all
      "
              />
            </div>
          </div>
        </section>

        <div className="my-7 border-t border-[var(--border-color)]" />

        {/* =====================================================
          STEP 2
      ===================================================== */}
        <section>
          <div className="flex items-center gap-3 mb-5">
            <span
              className="
      w-7 h-7
      rounded-full
      bg-[var(--accent)]/10
      text-[var(--accent)]
      flex items-center justify-center
      text-xs font-bold
    "
            >
              2
            </span>

            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Права доступа
              </h3>

              <p className="text-xs text-[var(--text-primary)]/35">
                Выберите роль пользователя в системе
              </p>
            </div>
          </div>

          <div className="pl-0 sm:pl-10 space-y-6">

            {/* Client roles */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Building2 className="w-4 h-4 text-[var(--text-primary)]/35" />

                <span className="text-sm font-medium text-[var(--text-primary)]/50">
                  Клиенты
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {clientRoles.map(r => {
                  const isSelected = role === r.value;

                  return (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => {
                        setRole(r.value);
                      }}
                      className={`
              relative
              p-4
              min-h-[100px]
              rounded-xl
              border
              text-left
              transition-all

              ${isSelected
                          ? `
                    bg-[var(--accent)]/[0.06]
                    border-[var(--accent)]/50
                    ring-1 ring-[var(--accent)]/10
                  `
                          : `
                    bg-[var(--bg-card)]
                    border-[var(--border-color)]
                    hover:bg-[var(--hover-2)]
                    hover:border-[var(--border-hover)]
                  `
                        }
            `}
                    >
                      {isSelected && (
                        <div
                          className="
                  absolute top-3 right-3
                  w-5 h-5
                  rounded-full
                  bg-[var(--accent)]
                  flex items-center justify-center
                "
                        >
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}

                      <div className="flex items-center gap-2.5 mb-2 pr-7">
                        <span
                          className={
                            isSelected
                              ? r.color
                              : 'text-[var(--text-primary)]/40'
                          }
                        >
                          {r.icon}
                        </span>

                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {r.label}
                        </span>
                      </div>

                      <p className="text-sm leading-5 text-[var(--text-primary)]/40">
                        {r.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Staff roles */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-[var(--text-primary)]/35" />

                <span className="text-sm font-medium text-[var(--text-primary)]/50">
                  Сотрудники
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {staffRoles.map(r => {
                  const isSelected = role === r.value;

                  return (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => {
                        setRole(r.value);
                        setCounterpartyId('');
                      }}
                      className={`
              relative
              p-4
              min-h-[100px]
              rounded-xl
              border
              text-left
              transition-all

              ${isSelected
                          ? `
                    bg-[var(--accent)]/[0.06]
                    border-[var(--accent)]/50
                    ring-1 ring-[var(--accent)]/10
                  `
                          : `
                    bg-[var(--bg-card)]
                    border-[var(--border-color)]
                    hover:bg-[var(--hover-2)]
                    hover:border-[var(--border-hover)]
                  `
                        }
            `}
                    >
                      {isSelected && (
                        <div
                          className="
                  absolute top-3 right-3
                  w-5 h-5
                  rounded-full
                  bg-[var(--accent)]
                  flex items-center justify-center
                "
                        >
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}

                      <div className="flex items-center gap-2.5 mb-2 pr-7">
                        <span
                          className={
                            isSelected
                              ? r.color
                              : 'text-[var(--text-primary)]/40'
                          }
                        >
                          {r.icon}
                        </span>

                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {r.label}
                        </span>
                      </div>

                      <p className="text-sm leading-5 text-[var(--text-primary)]/40">
                        {r.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
          STEP 3 — только клиент
      ===================================================== */}
        {needsCounterparty && (
          <>
            <div className="my-7 border-t border-[var(--border-color)]" />

            <section>
              <div className="flex items-center gap-3 mb-4">
                <span
                  className="
          w-7 h-7
          rounded-full
          bg-[var(--accent)]/10
          text-[var(--accent)]
          flex items-center justify-center
          text-xs font-bold
        "
                >
                  3
                </span>

                <div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    Контрагент
                  </h3>

                  <p className="text-xs text-[var(--text-primary)]/35">
                    К какой организации относится пользователь
                  </p>
                </div>
              </div>

              <div className="pl-0 sm:pl-10">
  <CounterpartyDropdown
    value={counterpartyId}
    onChange={nextId => {
      if (nextId !== counterpartyId) {
        setContactPersonId('');
        setContactPersons([]);
        setContactPersonsError(null);
      }
      setCounterpartyId(nextId);
    }}
    counterparties={counterparties}
  />

  {counterparties.length === 0 && (
    <p className="mt-2 text-sm text-[var(--warning)]/70 flex items-center gap-1.5">
      <AlertCircle className="w-3.5 h-3.5" />
      Нет контрагентов. Сначала создайте контрагента.
    </p>
  )}

  {needsCounterparty && counterpartyId && (
    <ContactPersonPicker
      value={contactPersonId}
      options={contactPersons}
      loading={contactPersonsLoading}
      error={contactPersonsError}
      onChange={setContactPersonId}
      onRetry={() => void loadContactPersons(counterpartyId)}
    />
  )}
</div>
            </section>
          </>
        )}

        {/* =====================================================
          FOOTER / SEND
      ===================================================== */}
        <div className="mt-8 pt-6 border-t border-[var(--border-color)]">
          {isFormValid && (
            <div className="mb-5 flex items-center gap-3 text-sm text-[var(--text-primary)]/50">
              <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />

              <span>
                Приглашение будет отправлено на{' '}
                <strong className="font-medium text-[var(--text-primary)]">
                  {email}
                </strong>
              </span>
            </div>
          )}

          <ActionButton
            type="button"
            onClick={handleSend}
            disabled={sending || !isFormValid}
            className="
    w-full
    py-4 px-6
    text-base font-semibold
          "
          >
            {sending ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Отправляем...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Отправить приглашение
              </>
            )}
          </ActionButton>

          {!isFormValid && (
            <p className="mt-3 text-center text-xs text-[var(--text-primary)]/30">
              Заполните обязательные поля, чтобы отправить приглашение
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
