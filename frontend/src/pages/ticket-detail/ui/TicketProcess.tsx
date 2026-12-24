import { ArrowRight, Check } from 'lucide-react';
import { STATUS_MAP } from '@/entities/ticket/presentation';
import type { Ticket, TicketHistoryItem } from '@/entities/types';

const date = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

type Step = { status: string; at?: string; actor?: string };

function recentSteps(ticket: Ticket, history: TicketHistoryItem[]) {
  const events = history
    .filter(event => ['ticket.status_changed', 'status_changed'].includes(event.action))
    .sort((a, b) => Date.parse(b.occurred_on) - Date.parse(a.occurred_on));
  const steps: Step[] = [];
  for (const event of events) {
    const status = event.changes?.new_status ?? event.new_value;
    if (typeof status !== 'string' || !Object.prototype.hasOwnProperty.call(STATUS_MAP, status)) continue;
    if (steps.at(-1)?.status === status) continue;
    steps.push({ status, at: event.occurred_on, actor: event.actor_id });
    if (steps.length === 3) break;
  }
  if (steps[0]?.status !== ticket.status) {
    steps.unshift({ status: ticket.status, at: ticket.status === 'new' ? ticket.created_at : undefined });
  }
  return steps.slice(0, 3);
}

export function TicketProcess({ ticket, history, actorNames, onHistory }: {
  ticket: Ticket;
  history: TicketHistoryItem[];
  actorNames: Map<string, string>;
  onHistory: () => void;
}) {
  const steps = recentSteps(ticket, history);
  return (
    <section aria-label="Ход заявки" className="rounded-xl border border-[var(--border-color)] p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Ход заявки</h3>
        <button type="button" className="flex items-center gap-1 text-sm text-[var(--accent)] hover:underline" onClick={onHistory}>
          Вся история <ArrowRight size={15}/>
        </button>
      </div>
      <ol>
        {steps.map(({ status, at, actor }, index) => (
          <li key={index} aria-current={index === 0 ? 'step' : undefined}
            className="relative flex items-start gap-3 pb-4 last:pb-0">
            {index < steps.length - 1 && <span aria-hidden className="absolute left-[9px] top-5 bottom-0 border-l border-[var(--border-color)]"/>}
            <span aria-hidden className={index === 0
              ? 'grid size-5 shrink-0 place-items-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]'
              : 'grid size-5 shrink-0 place-items-center rounded-full bg-[var(--hover-2)] text-[var(--text-secondary)]'}>
              {index === 0 ? <span className="size-2 rounded-full bg-current"/> : <Check size={13}/>}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className={index === 0 ? 'font-semibold' : 'text-[var(--text-secondary)]'}>
                  {STATUS_MAP[status]?.label ?? status}
                </span>
                {at && <time className="text-sm text-[var(--text-secondary)]" dateTime={at}>{date.format(new Date(at))}</time>}
              </div>
              <p className="break-words text-sm text-[var(--text-secondary)]">
                {[index === 0 && 'Сейчас', actor && actorNames.get(actor)].filter(Boolean).join(' · ')}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {steps.at(-1)?.at !== ticket.created_at && (
        <p className="mt-4 border-t border-[var(--border-color)] pt-3 text-sm text-[var(--text-secondary)]">
          Заявка создана · {date.format(new Date(ticket.created_at))}
        </p>
      )}
    </section>
  );
}
