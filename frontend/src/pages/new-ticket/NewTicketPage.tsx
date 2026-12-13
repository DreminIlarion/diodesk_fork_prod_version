import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clock,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { SpellCheckField } from '@/features/spell-check/SpellCheckField';
import { TicketEditor } from '@/features/ticket-editor/TicketEditor';
import { useNewTicketModel } from './model/useNewTicketModel';
import { TicketBinding } from './ui/TicketBinding';
import { Dropdown } from './ui/SelectSearch';
import { TicketFiles } from './ui/TicketFiles';
import { ClassificationStep } from './ui/ClassificationStep';
import { ReviewStep } from './ui/ReviewStep';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/entities/session/model/authStore';

// =============================================================================
// Component
// =============================================================================
export default function NewTicketPage() {
  const location = useLocation();
  const email = useAuthStore((s) => s.user?.email);
  return <TicketScreen key={JSON.stringify([email, location.key, location.search])} />;
}
function TicketScreen() {
  const model = useNewTicketModel();
  const {
    pageRef,
    returnToOrigin,
    setShowExitConfirm,
    step,
    setStep,
    hasDraft,
    title,
    validationErrors,
    canSelectCounterparty,
    cpName,
    isCustomer,
    customerCounterparty,
    workTypeCounterpartyId,
    loadingWorkTypes,
    workTypeOptions,
    showWorkTypeDropdown,
    setShowWorkTypeDropdown,
    workType,
    setWorkType,
    setTitle,
    descriptionBlocks,
    setDescriptionBlocks,
    goToPreviousStep,
    backButtonLabel,
    nextButtonDisabled,
    goToNextStep,
    submitting,
    handleSubmit,
    showExitConfirm,
    discardDraft,
    bindingPending,
    bindingError,
    retryBinding,
    submitError,
    hasContent,
  } = model;

  // =============================================================================
  // Render
  // =============================================================================

  if (bindingPending)
    return (
      <div role="status" className="flex items-center justify-center gap-3 p-12">
        <Loader2 className="animate-spin" />
        Загружаем данные заявки…
      </div>
    );
  if (bindingError)
    return (
      <div role="alert" className="space-y-4 p-6">
        <p>{bindingError}</p>
        <div className="flex gap-5">
          <button onClick={returnToOrigin}>Назад</button>
          <button onClick={retryBinding}>Повторить</button>
          {hasDraft && (
            <button
              onClick={() => {
                discardDraft();
                window.location.reload();
              }}
            >
              Удалить черновик
            </button>
          )}
        </div>
      </div>
    );
  return (
    <div ref={pageRef} className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
      {/* Header */}

      <header className="mb-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <button
              type="button"
              disabled={submitting}
              onClick={returnToOrigin}
              className="mb-5 inline-flex items-center gap-2 text-base font-medium
                   text-[var(--text-primary)]/60 transition-colors hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-5 w-5" />
              Назад
            </button>

            <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Новая заявка</h1>
            <p className="mt-1.5 text-base text-[var(--text-primary)]/50">Заполните информацию о заявке</p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => (hasContent ? setShowExitConfirm(true) : returnToOrigin())}
            aria-label="Закрыть"
            className="rounded-xl p-2.5 text-[var(--text-primary)]/45
                 transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)]"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </header>

      {/* Stepper */}

      <div
        className="
          mb-6 grid grid-cols-3 overflow-hidden
          rounded-xl border border-[var(--border-color)]
          bg-[var(--hover-1)]
        "
      >
        {[
          { num: 1, label: 'Описание' },
          { num: 2, label: 'Классификация' },
          { num: 3, label: 'Проверка' },
        ].map((item) => {
          const active = step === item.num;
          const done = step > item.num;

          return (
            <button
              key={item.num}
              type="button"
              disabled={item.num > step}
              onClick={() => {
                if (item.num < step) {
                  setStep(item.num);
                }
              }}
              className={`
                relative flex items-center justify-center gap-3
                px-3 py-4 text-base font-medium transition
                ${
                  active
                    ? 'bg-[var(--hover-2)] text-[var(--text-primary)]'
                    : done
                      ? 'text-[var(--text-primary)]/70 hover:bg-[var(--hover-2)]'
                      : 'cursor-default text-[var(--text-primary)]/35'
                }
              `}
            >
              <span
                className={`
                  flex h-8 w-8 shrink-0 items-center justify-center
                  rounded-full text-sm font-semibold
                  ${
                    active
                      ? 'bg-[var(--accent)] text-white'
                      : done
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-[var(--hover-2)]'
                  }
                `}
              >
                {done ? <Check className="h-4 w-4" /> : item.num}
              </span>

              <span className="hidden sm:block">{item.label}</span>

              {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--accent)]" />}
            </button>
          );
        })}
      </div>

      {/* Draft notice */}

      {hasDraft && step === 1 && hasContent && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 px-4 py-3">
          <Clock className="h-5 w-5 shrink-0 text-blue-400" />

          <span className="text-base text-[var(--text-primary)]/65">Восстановлен сохранённый черновик</span>
        </div>
      )}

      {submitError && (
        <p role="alert" className="mb-4 text-red-500">
          {submitError}
        </p>
      )}
      {/* Main */}

      <main
        className="
          overflow-visible rounded-2xl
          border border-[var(--border-color)]
          bg-[var(--bg-secondary)]
        "
      >
        <div className="p-5 sm:p-7 md:p-8">
          {/* ================================================================= */}
          {/* STEP 1 */}
          {/* ================================================================= */}

          {step === 1 && (
            <div className="space-y-8">
              {/* Validation */}

              {validationErrors.length > 0 && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />

                    <div>
                      <p className="font-medium text-red-300">Проверьте заполнение формы</p>

                      <div className="mt-1.5 space-y-1">
                        {validationErrors.map((error) => (
                          <p key={error} className="text-sm text-red-300/80">
                            {error}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Binding */}

              {canSelectCounterparty && <TicketBinding model={model} />}

              {!canSelectCounterparty && model.selectedProject && (
                <section>
                  <h2 className="font-semibold">Проект</h2>
                  <p>{model.projectSearch}</p>
                  {model.selectedStage && <p>Этап · {model.selectedStage.name}</p>}
                </section>
              )}
              {/* Customer */}

              {isCustomer && customerCounterparty && (
                <section>
                  <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
                    Контрагент
                  </label>

                  <div className="flex items-center gap-3 text-base text-[var(--text-primary)]">
                    <Building2 className="h-5 w-5 text-blue-400" />

                    <span>{cpName(customerCounterparty)}</span>

                    {customerCounterparty.inn && (
                      <span className="text-[var(--text-primary)]/45">· ИНН {customerCounterparty.inn}</span>
                    )}
                  </div>
                </section>
              )}

              {workTypeCounterpartyId && (
                <section>
                  <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
                    Вид работ
                  </label>

                  <div className="relative">
                    <button
                      type="button"
                      disabled={loadingWorkTypes || workTypeOptions.length === 0}
                      aria-expanded={showWorkTypeDropdown}
                      onClick={() => setShowWorkTypeDropdown((open) => !open)}
                      className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-3 text-left text-base text-[var(--text-primary)] transition-colors hover:bg-[var(--hover-2)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span
                        className={`min-w-0 flex-1 truncate ${
                          workType ? '' : 'text-[var(--text-primary)]/45'
                        }`}
                      >
                        {loadingWorkTypes
                          ? 'Загружаем виды работ…'
                          : workType ||
                            (workTypeOptions.length > 0
                              ? '— выберите вид работ —'
                              : 'Нет доступных видов работ')}
                      </span>

                      <svg
                        aria-hidden="true"
                        className="ml-3 h-4 w-4 shrink-0 text-[var(--text-primary)]/45"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="m6 9 6 6 6-6"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>

                    {showWorkTypeDropdown && !loadingWorkTypes && workTypeOptions.length > 0 && (
                      <Dropdown>
                        {workTypeOptions.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => {
                              setWorkType(option);
                              setShowWorkTypeDropdown(false);
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--hover-2)]"
                          >
                            <span className="min-w-0 truncate text-base text-[var(--text-primary)]">
                              {option}
                            </span>

                            {workType === option && <Check className="h-5 w-5 shrink-0 text-emerald-400" />}
                          </button>
                        ))}
                      </Dropdown>
                    )}
                  </div>

                  {!loadingWorkTypes && workTypeOptions.length === 0 && (
                    <p className="mt-1 text-sm text-[var(--text-primary)]/45">
                      В подписанных договорах контрагента не найдены виды работ.
                    </p>
                  )}
                </section>
              )}

              <div className="border-t border-[var(--border-color)]" />

              {/* Title */}

              <section>
                <SpellCheckField value={title} onChange={setTitle} label="Тема заявки *">
                  <input
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Кратко опишите проблему или задачу"
                    className={`
                      input-field w-full py-3.5 text-lg
                      ${validationErrors.includes('Укажите тему заявки') ? 'border-red-500' : ''}
                    `}
                  />
                </SpellCheckField>
              </section>

              {/* Description */}

              <section>
                <label className="mb-3 block text-lg font-semibold text-[var(--text-primary)]">
                  Описание
                  <span className="ml-1 text-red-400">*</span>
                </label>

                <div
                  className={
                    validationErrors.includes('Добавьте описание заявки')
                      ? 'rounded-2xl ring-1 ring-red-500/50'
                      : ''
                  }
                >
                  <TicketEditor blocks={descriptionBlocks} onChange={setDescriptionBlocks} />
                </div>
              </section>

              {/* Files */}

              <TicketFiles model={model} />
            </div>
          )}

          {/* ================================================================= */}
          {/* STEP 2 */}
          {/* ================================================================= */}

          {step === 2 && <ClassificationStep model={model} />}

          {/* ================================================================= */}
          {/* STEP 3 */}
          {/* ================================================================= */}

          {step === 3 && <ReviewStep model={model} />}
        </div>

        {/* Navigation */}

        <footer
          className="
            flex items-center justify-between
            border-t border-[var(--border-color)]
            px-5 py-5 sm:px-7 md:px-8
          "
        >
          {step > 1 ? (
            <button
              type="button"
              onClick={goToPreviousStep}
              className="
                inline-flex items-center gap-2
                rounded-xl border border-[var(--border-color)]
                px-5 py-3
                text-base font-medium
                text-[var(--text-primary)]/70
                transition
                hover:bg-[var(--hover-1)]
                hover:text-[var(--text-primary)]
              "
            >
              <ArrowLeft className="h-5 w-5" />
              {backButtonLabel}
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              disabled={nextButtonDisabled}
              onClick={goToNextStep}
              className="
                ml-auto inline-flex items-center gap-2
                rounded-xl bg-[var(--accent)]
                px-7 py-3
                text-base font-semibold text-white
                transition hover:brightness-110
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              {step === 1 ? 'К классификации' : 'К проверке'}

              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="
                ml-auto inline-flex items-center gap-2
                rounded-xl bg-[var(--accent)]
                px-7 py-3
                text-base font-semibold text-white
                transition hover:brightness-110
                disabled:opacity-50
              "
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Создаём...
                </>
              ) : (
                <>
                  <FileText className="h-5 w-5" />
                  Создать заявку
                </>
              )}
            </button>
          )}
        </footer>
      </main>
      {showExitConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowExitConfirm(false)}
          />

          <div className="relative w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10">
                <AlertTriangle className="h-6 w-6 text-amber-500" />
              </div>

              <h3 className="mb-2 text-lg font-bold text-[var(--text-primary)]">Сохранить черновик?</h3>

              <p className="text-sm text-[var(--text-primary)]/50">
                У вас есть незаконченная заявка. Сохранить её на будущее?
              </p>
            </div>

            <div className="flex border-t border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => {
                  discardDraft();
                  setShowExitConfirm(false);
                  returnToOrigin();
                }}
                className="flex-1 py-3.5 text-sm font-medium text-[var(--text-primary)]/60
                     hover:bg-[var(--hover-1)] transition-colors"
              >
                Не сохранять
              </button>

              <button
                type="button"
                onClick={() => {
                  // Черновик уже сохраняется автоматически (autosave), просто выходим
                  setShowExitConfirm(false);
                  returnToOrigin();
                }}
                className="flex flex-1 items-center justify-center gap-2
                     border-l border-[var(--border-color)]
                     py-3.5 text-sm font-semibold
                     text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
