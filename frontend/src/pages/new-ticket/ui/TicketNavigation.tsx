import { ArrowLeft, ArrowRight, Check, FileText, Loader2 } from 'lucide-react';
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
          {missing ? <span className="nt-pending">Осталось заполнить · {missingFields.length}</span> :
            <span className="nt-ready"><Check size={18}/>{model.currentType?.label} · {model.currentPriority?.label} приоритет</span>}
        </div>
      ) : (
        <button type="button" disabled={submitting} onClick={goToPreviousStep} className="nt-prev">
          <ArrowLeft size={18}/>Назад
        </button>
      )}
      {step === 1 && missing ? (
        <ActionButton type="button" onClick={findField}>{missing.message}<ArrowRight size={17}/></ActionButton>
      ) : step === 1 ? (
        <div className="nt-path">
          <button type="button" className="nt-prev" onClick={goToNextStep}>Изменить тип и приоритет</button>
          <ActionButton type="button" onClick={model.review}>К проверке<ArrowRight size={18}/></ActionButton>
        </div>
      ) : step === 2 ? (
        <ActionButton type="button" onClick={goToNextStep}>К проверке<ArrowRight size={18}/></ActionButton>
      ) : (
        <ActionButton type="button" disabled={submitting} onClick={handleSubmit}>
          {submitting ? <><Loader2 size={18} className="animate-spin"/>Создаём…</> :
            <><FileText size={18}/>Создать заявку</>}
        </ActionButton>
      )}
    </footer>
  );
}
