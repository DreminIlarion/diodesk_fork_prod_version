import { CopyField } from '@/shared/ui/CopyValue';
import { Link } from 'react-router-dom';
import { ArrowUpRight, FileText, Ticket } from 'lucide-react';
import type { Counterparty } from '@/entities/types';
import type { useCounterpartyDetailModel } from '../model/useCounterpartyDetailModel';
import { shouldShowKpp } from '../lib/helpers';
import { TICKET_STATUS_LABELS } from '../model/config';

type Props = { model: ReturnType<typeof useCounterpartyDetailModel> & { counterparty: Counterparty } };

export function CounterpartyOverview({ model }: Props) {
  const { counterparty, tickets, setActiveTab, statusClr, fmtDateShort } = model;
  const { counterparty_type: type, inn, kpp, okpo } = counterparty;
  const active = tickets.filter(t => !['Закрыт', 'Решён', 'Отменён', 'Отклонён'].includes(TICKET_STATUS_LABELS[t.status] ?? t.status)).length;
  const recent = [...tickets].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);

  return (
    <div className="pd-stack">
      <section className="pd-panel">
        <h2><FileText size={20} />Реквизиты</h2>
        <dl className="cp-fields">
          <div><dt>Тип контрагента</dt><dd>{type}</dd></div>
          <div><dt>ИНН</dt><dd>{inn ? <CopyField value={inn}/> : '—'}</dd></div>
          {shouldShowKpp(type) && kpp && <div><dt>КПП</dt><dd><CopyField value={kpp}/></dd></div>}
          {okpo && okpo !== 'None' && <div><dt>ОКПО</dt><dd><CopyField value={okpo}/></dd></div>}
        </dl>
      </section>
      <section className="pd-panel">
        <div className="pd-between">
          <h2><Ticket size={20} />Последние заявки</h2>
          <button onClick={() => setActiveTab('tickets')}>Все заявки <ArrowUpRight size={15} /></button>
        </div>
        <p>{tickets.length ? `Активных заявок — ${active} из ${tickets.length}` : 'Заявок пока нет'}</p>
        {recent.map(ticket => (
          <Link className="pd-ticket" to={`/tickets/${ticket.number}`} key={ticket.id}>
            <div>
              <strong>{ticket.title}</strong>
              <small>{ticket.number} · {fmtDateShort(ticket.created_at)}</small>
            </div>
            <span className={`pd-badge ${statusClr(ticket.status)}`}>
              {TICKET_STATUS_LABELS[ticket.status] ?? ticket.status}
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
