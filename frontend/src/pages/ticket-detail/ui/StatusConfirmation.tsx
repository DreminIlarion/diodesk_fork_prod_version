import { useState } from 'react';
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
  paused: 'На паузу',
  rejected: 'Отклонить',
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
  const [reason,setReason] = useState('');
  const pause = target === 'paused';
  const cancel = target === 'canceled';
  const busy = updatingStatus || archiving;

  return <Dialog.Root open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="ts-shade"/>
      <Dialog.Content className="ts-confirm">
        <Dialog.Title>{!model.isStaff ? (target==='closed' ? 'Подтвердить решение?' : 'Вернуть заявку в работу?') : cancel ? 'Отменить заявку?' : 'Изменить статус заявки?'}</Dialog.Title>
        <Dialog.Description asChild>
          <div>
            <div className="ts-change">
              <span>{STATUS_LABELS[ticket.status]}</span><ArrowRight size={18} aria-label="на"/>
              <strong>{STATUS_LABELS[target]}</strong>
            </div>
            {cancel && <p>Если отменили по ошибке, переоткройте заявку в разделе «Управление».</p>}
          </div>
        </Dialog.Description>
        {pause && <label className="block my-3 text-sm">Причина паузы
          <textarea maxLength={500} required value={reason} onChange={e=>setReason(e.target.value)}
            className="mt-2 block w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-3"
            placeholder="Например, ждём обновления сервера" /></label>}
        <footer>
          <Dialog.Close className="ts-reset" disabled={busy}>Не менять</Dialog.Close>
          <ActionButton variant={cancel ? 'default' : 'save'} disabled={busy || (pause && !reason.trim())}
            onClick={() => handleStatusChange(target, pause ? reason.trim() : undefined)}>
            {updatingStatus && <Loader2 className="animate-spin" size={16}/>}
            {!model.isStaff ? (target==='closed' ? 'Закрыть заявку' : 'Вернуть в работу') : cancel ? 'Отменить заявку' : 'Изменить статус'}
          </ActionButton>
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
