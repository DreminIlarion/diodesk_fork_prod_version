import { STATUS_MAP } from '@/entities/ticket/presentation';
import type { Ticket, TicketHistoryItem } from '@/entities/types';
import { ArrowRight } from 'lucide-react';

export function TicketProcess({ticket,history,onHistory}: {
  ticket: Ticket; history: TicketHistoryItem[]; onHistory: () => void;
}) {
  const events = [...history].reverse().filter(e=>e.action==='ticket.status_changed' || e.action==='status_changed');
  const steps: {status:string; at:string}[] = [];
  function add(value:unknown,at:string) {
    if (typeof value==='string' && STATUS_MAP[value] && steps[steps.length-1]?.status!==value)
      steps.push({status:value,at});
  }
  const initial = events[0]?.changes?.old_status ?? events[0]?.old_value;
  add(initial, initial==='new' ? ticket.created_at : '');
  for (const event of events) add(event.changes?.new_status ?? event.new_value,event.occurred_on);
  add(ticket.status,ticket.status==='new' ? ticket.created_at : '');
  return <section aria-label="Ход заявки" className="rounded-xl border border-[var(--border-color)] p-4">
    <div className="flex items-center justify-between gap-2 mb-3">
      <strong>Ход заявки</strong>
      <button className="text-sm hover:underline" onClick={onHistory}>Вся история →</button>
    </div>
    <ol className="flex flex-wrap gap-3 items-center">
      {steps.map(({status,at},i)=><li key={i} className="flex items-center gap-3">
        {i>0 && <ArrowRight size={15} className="text-[var(--text-secondary)]"/>}
        <div className={i===steps.length-1?'rounded-lg px-3 py-2 bg-[var(--hover-2)] font-semibold':''}>
          {STATUS_MAP[status].label}
          <small className="block text-[var(--text-secondary)] font-normal">
            {i===steps.length-1 && 'Сейчас '}
            {at && new Date(at).toLocaleString('ru-RU',{day:'numeric', month:'short',hour:'2-digit',minute:'2-digit'})}
          </small>
        </div>
      </li>)}
    </ol>
  </section>;
}
