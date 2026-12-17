import { ArrowLeft, ArrowRight, Check, FileText, Loader2, Locate } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { useNewTicketModel } from '../model/useNewTicketModel';

export function TicketNavigation({ model }: { model: ReturnType<typeof useNewTicketModel> }) {
  const { step, missingFields, goToNextStep, goToPreviousStep, handleSubmit, submitting, pageRef } = model;
  const missing = missingFields[0];

  function findField() {
    const group = pageRef.current?.querySelector<HTMLElement>(`[data-field="${missing.field}"]`);
    const control = group?.querySelector<HTMLElement>('input:enabled:not([hidden],[type=hidden],[type=file]), textarea:enabled, [contenteditable=true]')
      ?? group?.querySelector<HTMLElement>('button:enabled');
    control?.focus({preventScroll:true});
    (control ?? group)?.scrollIntoView({
      block:'center', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return (
    <footer className="nt-nav">
      {step === 1 ? (
        <div aria-live="polite">
          {missing ? (
            <button type="button" className="nt-locate" onClick={findField} title="Перейти к полю">
              <Locate size={18}/><span>{missing.message}</span>
            </button>
          ) : <span className="nt-ready"><Check size={18}/>Можно продолжить</span>}
        </div>
      ) : (
        <button type="button" disabled={submitting} onClick={goToPreviousStep} className="nt-prev">
          <ArrowLeft size={18}/>Назад
        </button>
      )}
      {step < 3 ? (
        <ActionButton type="button" disabled={!!missing} onClick={goToNextStep}>
          Далее<span className="nt-target">{step === 1 ? ' · Классификация' : ' · Проверка'}</span>
          <ArrowRight size={18}/>
        </ActionButton>
      ) : (
        <ActionButton type="button" disabled={submitting} onClick={handleSubmit}>
          {submitting ? <><Loader2 size={18} className="animate-spin"/>Создаём…</> :
            <><FileText size={18}/>Создать заявку</>}
        </ActionButton>
      )}
    </footer>
  );
}
