import { singleLine } from '@/shared/lib/displayText';
import '@/shared/ui/ticketPage.css';
import './newTicket.css';
import './compose.css';
import { TicketNavigation } from './ui/TicketNavigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  Clock,
  Paperclip, PenLine, Layers3,
  Loader2,
} from 'lucide-react';
import { SpellCheckField } from '@/features/spell-check/SpellCheckField';
import { TicketEditor } from '@/features/ticket-editor/TicketEditor';
import { useNewTicketModel } from './model/useNewTicketModel';
import {CustomerBinding} from './ui/CustomerBinding';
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
    missingFields,
    goToNextStep,
    submitting,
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
    <div ref={pageRef} className="nt-page">
      <header className="compose-head">
        <button type="button" aria-label="Назад" disabled={submitting}
          onClick={() => hasContent ? setShowExitConfirm(true) : returnToOrigin()}><ArrowLeft size={21}/></button>
        <h1>Новая заявка</h1>
        <nav aria-label="Этапы создания заявки">
          {['Описание', 'Тип, приоритет и теги', 'Проверка'].map((label,i) => (
            <button type="button" key={label} disabled={submitting || i+1===step || (step===1 && (i===2 || !!missingFields.length))}
              aria-current={i+1===step ? 'step':undefined} data-done={step>i+1}
              onClick={() => i===step ? goToNextStep() : setStep(i+1)}>
              <b>{step>i+1 ? <Check size={16}/> : i+1}</b>{label}
            </button>
          ))}
        </nav>
      </header>
      {step===2 && <div className="compose-subject">
        <Layers3 size={18}/><strong title={title}>{title}</strong>
        <button type="button" className="compose-edit" onClick={()=>setStep(1)}><PenLine size={15}/>Изменить</button>
      </div>}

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

      <div className="nt-form">
        <div className={step === 1 ? 'nt-first' : 'compose-content'}>
          {step === 1 && (
            <>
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

              <div className="nt-topic">
                <div className="compose-intro"><span><PenLine size={22}/></span>
                  <div><h2>{isCustomer ? 'Чем вам помочь?' : 'Суть обращения'}</h2>
                  <p>{isCustomer ? 'Опишите, что произошло и какого результата вы ожидали.' : 'Укажите, что нужно сделать и на кого это влияет.'}</p></div>
                </div>

              {/* Title */}

              <section data-field="title">
                <SpellCheckField value={title} onChange={setTitle} label="Тема *">
                  <input aria-invalid={validationErrors.includes('Укажите тему заявки')}
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(singleLine(event.target.value))}
                    placeholder="Например, не формируется отчёт за месяц"
                    className={`
                      input-field w-full py-3.5 text-lg
                      ${validationErrors.includes('Укажите тему заявки') ? 'border-red-500' : ''}
                    `}
                  />
                </SpellCheckField>
              </section>

              {/* Description */}

              <section data-field="description">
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

                <details className="nt-optional">
                  <summary><Paperclip size={17}/>Приложить файлы{model.generalFiles.length ? ' · '+model.generalFiles.length : ''}</summary>
                  <TicketFiles model={model} />
                </details>
              </div>
              <aside className={canSelectCounterparty ? "nt-context nt-source" : "nt-context"}>
              {/* Binding */}

              {canSelectCounterparty && <TicketBinding model={model} />}

              {isCustomer && customerCounterparty && (
                <section className="compose-company">
                  <Building2 size={20}/>
                  <div><small>Контрагент</small><strong>{cpName(customerCounterparty)}</strong>
                  {customerCounterparty.inn && <small>ИНН {customerCounterparty.inn}</small>}</div>
                </section>
              )}
              {isCustomer&&<CustomerBinding model={model}/>}
              {!isCustomer && !canSelectCounterparty && model.selectedProject && (
                <section>
                  <h2 className="font-semibold">Проект</h2>
                  <p>{model.projectSearch}</p>
                  {model.selectedStage && <p>Этап · {model.selectedStage.name}</p>}
                </section>
              )}
              {workTypeCounterpartyId && (loadingWorkTypes || workTypeOptions.length > 0) && (
                <section>
                  <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
                    Вид работ <span className="text-sm font-normal text-[var(--text-secondary)]">(необязательно)</span>
                  </label>

                  <div className="relative">
                    <button data-control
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
                              ? 'Не указывать'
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
                        {['', ...workTypeOptions].map((option) => (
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
                              {option || 'Не указывать'}
                            </span>

                            {workType === option && <Check className="h-5 w-5 shrink-0 text-emerald-400" />}
                          </button>
                        ))}
                      </Dropdown>
                    )}
                  </div>

                </section>
              )}



              </aside>
            </>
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

        <TicketNavigation model={model} />
      </div>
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
