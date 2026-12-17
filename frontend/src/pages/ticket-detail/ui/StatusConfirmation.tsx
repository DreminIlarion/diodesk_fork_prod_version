import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, Loader2 } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { STATUS_LABELS } from '../model/config';
import type { TicketModel } from './StatusField';
import './statusConfirmation.css';

export const actions: Record<string, string> = {
  pending_approval: 'На согласование',
  open: 'Открыть',
  in_progress: 'В работу',
  waiting: 'Ожидать ответа',
  resolved: 'Отметить решённой',
  closed: 'Закрыть заявку',
  reopened: 'Переоткрыть',
  canceled: 'Отменить заявку',
};

interface Props {
  model: TicketModel;
  target: string;
  onClose: () => void;
}

export function StatusConfirmation({model, target, onClose}: Props) {
  const {ticket, updatingStatus, archiving, handleStatusChange} = model;
  const cancel = target === 'canceled';
  const busy = updatingStatus || archiving;

  return <Dialog.Root open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="ts-shade"/>
      <Dialog.Content className="ts-confirm">
        <Dialog.Title>{cancel ? 'Отменить заявку?' : 'Изменить статус заявки?'}</Dialog.Title>
        <Dialog.Description asChild>
          <div>
            <div className="ts-change">
              <span>{STATUS_LABELS[ticket.status]}</span><ArrowRight size={18} aria-label="на"/>
              <strong>{STATUS_LABELS[target]}</strong>
            </div>
            {cancel && <p>Вернуть заявку в работу после отмены нельзя.</p>}
          </div>
        </Dialog.Description>
        <footer>
          <Dialog.Close className="ts-reset" disabled={busy}>Не менять</Dialog.Close>
          <ActionButton variant={cancel ? 'default' : 'save'} disabled={busy}
            onClick={() => handleStatusChange(target)}>
            {updatingStatus && <Loader2 className="animate-spin" size={16}/>}
            {cancel ? 'Отменить заявку' : 'Изменить статус'}
          </ActionButton>
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
