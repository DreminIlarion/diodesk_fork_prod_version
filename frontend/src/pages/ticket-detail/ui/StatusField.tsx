import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import { StatusConfirmation } from './StatusConfirmation';
import { useState } from 'react';
import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { STATUS_DESCRIPTIONS, STATUS_LABELS } from '../model/config';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import './statusField.css';

type Model = ReturnType<typeof useTicketDetailModel>;
export type TicketModel = Model & {ticket: NonNullable<Model['ticket']>};

export function StatusField({model, compact = false}: {model:TicketModel; compact?:boolean}) {
  const {ticket, availableStatuses, updatingStatus, handleStatusChange, archiving} = model;
  const [confirm,setConfirm] = useState(false);
  const [picked, setPicked] = useState('');
  const current: string = ticket.status;
  const value = availableStatuses.includes(picked) ? picked : current;
  const changed = current !== value;
  const badge = <TicketBadge kind="status" value={value}/>;
  if (!model.isStaff || !availableStatuses.length) return badge;
  const disabled = updatingStatus || archiving;

  return <div className="ts-field" data-compact={compact}>
    <Select.Root value={value} onValueChange={setPicked} disabled={disabled}>
      <Select.Trigger aria-label={'Статус заявки, ' + STATUS_LABELS[value]} className="ts-trigger">
        <Select.Value>{badge}</Select.Value>
        <Select.Icon><ChevronDown size={16}/></Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="ts-menu" position="popper" sideOffset={6} collisionPadding={12}>
          <Select.Viewport>
            {[current, ...availableStatuses].map(status =>
              <Select.Item key={status} value={status} className="ts-option">
                <Select.ItemText><TicketBadge kind="status" value={status} compact/></Select.ItemText>
                {status === current && <small>Текущий</small>}
                <Select.ItemIndicator><Check size={16}/></Select.ItemIndicator>
              </Select.Item>
            )}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
    {changed && <div className="ts-save">
      <span role="status">{value === 'canceled' ? 'Поддержка сможет переоткрыть заявку в разделе «Управление».' :
        'Сейчас «' + STATUS_LABELS[current] + '». После сохранения — «' + STATUS_LABELS[value] + '».'}</span>
      <ActionButton variant="save" disabled={disabled} onClick={() => value==='paused' ? setConfirm(true) : handleStatusChange(value)}>
        {updatingStatus ? <Loader2 className="animate-spin" size={16}/> : <Check size={16}/>}
        {value === 'canceled' ? 'Отменить заявку' : 'Сохранить'}
      </ActionButton>
      <button className="ts-reset" disabled={disabled} onClick={() => setPicked('')}>Не менять</button>
    </div>}
    {confirm && changed && <StatusConfirmation target={value} model={model} onClose={()=>setConfirm(false)}/>}
    {!compact && !changed && <p>{STATUS_DESCRIPTIONS[current]}</p>}
  </div>;
}
