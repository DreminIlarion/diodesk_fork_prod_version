import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import { ArrowRight } from 'lucide-react';
import { STATUS_LABELS } from '../model/config';
import './statusGuide.css';

const meanings: Record<string, string> = {
  new: 'Ждёт обработки',
  pending_approval: 'Ждёт решения',
  open: 'Можно начать работу',
  in_progress: 'Исполнитель работает',
  waiting: 'Нужен ответ клиента',
  paused: 'Работа приостановлена',
  resolved: 'Ждёт подтверждения',
  closed: 'Работа завершена',
  reopened: 'Нужна доработка',
  rejected: 'Не согласовано',
  canceled: 'Работа отменена',
};

interface Props {
  current: string;
  available: string[];
  disabled: boolean;
  onPick: (status: string) => void;
}

export function StatusGuide({current, available, disabled, onPick}: Props) {
  return <div className="sg">
    <table aria-label="Все статусы заявки">
      <thead><tr><th>Статус</th><th>Что означает</th><th>Переход</th></tr></thead>
      <tbody>
        {Object.entries(STATUS_LABELS).map(([status, label]) => {
          const here = current === status;
          const allowed = available.includes(status);
          return <tr key={status} className="sg-row" data-state={here ? 'current' : allowed ? 'available' : 'other'}>
            <th scope="row"><TicketBadge kind="status" value={status} compact/></th>
            <td>{meanings[status]}</td>
            <td>{here ? 'Текущий' : allowed ?
              <button type="button" disabled={disabled} onClick={() => onPick(status)}
                aria-label={'Перейти в статус «' + label + '»'}>
                Перейти <ArrowRight size={15}/>
              </button> : '—'}</td>
          </tr>;
        })}
      </tbody>
    </table>
  </div>;
}
