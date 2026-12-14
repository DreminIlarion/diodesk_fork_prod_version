import { Archive, ChevronDown, UserRound } from 'lucide-react';
import { StatusGuide } from './StatusGuide';
import type { TicketModel } from './StatusField';
import { useState } from 'react';
import { StatusConfirmation, actions } from './StatusConfirmation';
import { STATUS_LABELS, STATUS_DESCRIPTIONS } from '../model/config';

export function TicketManagement({model}: {model: TicketModel}) {
  const {ticket, availableStatuses, canAssign, getAssigneeName, setShowAssigneeModal,
    loadSupportUsers, canArchive, setShowArchiveConfirm, archiving, updatingStatus} = model;
  const current: string = ticket.status;
  const [picked, setPicked] = useState('');
  const disabled = updatingStatus || archiving;
  const lockedReason = ticket.is_archived ? 'Заявка в архиве' :
    current === 'canceled' ? 'Для отменённой заявки исполнитель не нужен' :
    current === 'closed' ? 'Сначала переоткройте заявку' :
    current === 'paused' ? 'Сначала возобновите работу' :
    current === 'rejected' ? 'Нужно повторное согласование' :
    'Можно назначить после согласования заявки';
  return <div className="td-management">
    <div className="ts-row">
      <h3>Статус</h3>
      <div>
        <div className="ts-quick">
          <span className={'td-state border ' + model.getStatusColor(current)}>{STATUS_LABELS[current] ?? current}</span>
          {availableStatuses.map(status =>
            <button type="button" key={status} disabled={disabled} data-cancel={status === 'canceled'}
              onClick={() => setPicked(status)}>{actions[status] ?? STATUS_LABELS[status]}</button>
          )}
        </div>
        {!availableStatuses.length && <p>{ticket.is_archived ? 'Заявка в архиве' : STATUS_DESCRIPTIONS[current]}</p>}
      </div>
    </div>
    <div className="ts-row">
      <h3>Исполнитель</h3>
      {canAssign ? <button className="ts-trigger" disabled={updatingStatus || archiving}
        onClick={() => {void loadSupportUsers(); setShowAssigneeModal(true);}}>
        <UserRound size={17}/><span>{ticket.assignee_id ? getAssigneeName() : 'Выберите сотрудника'}</span>
        <ChevronDown size={16}/>
      </button> : <div>{ticket.assignee_id && <strong>{getAssigneeName()}</strong>}<p>{lockedReason}</p></div>}
    </div>
    <div className="td-manage-tools">
      <details className="td-guide">
        <summary>Все статусы <ChevronDown size={16}/></summary>
        <StatusGuide current={current} available={availableStatuses} disabled={disabled} onPick={setPicked}/>
      </details>
      {!ticket.is_archived && canArchive() &&
        <button className="td-archive" disabled={archiving || updatingStatus} onClick={() => setShowArchiveConfirm(true)}>
          <Archive size={16}/>В архив
        </button>}
    </div>
    {availableStatuses.includes(picked) &&
      <StatusConfirmation model={model} target={picked} onClose={() => setPicked('')}/>}
  </div>;
}
