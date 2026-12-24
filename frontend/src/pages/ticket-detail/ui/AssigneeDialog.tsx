import { ProfilePhoto } from '@/shared/ui/ProfilePhoto';
import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import './assigneeDialog.css';

type Model = ReturnType<typeof useTicketDetailModel>;

export function AssigneeDialog({model}: {model: Model & {ticket: NonNullable<Model['ticket']>}}) {
  const {ticket, user, filteredUsers, loadingSupports, updatingAssignee, searchUser,
    setSearchUser, setShowAssigneeModal, handleAssign, getAssigneeName} = model;
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState('');
  const chosen = filteredUsers.find(person => person.id === selected);
  const self = user?.user_id ?? (user && 'id' in user ? user.id : null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function close() {
    if (updatingAssignee) return;
    setSearchUser('');
    setShowAssigneeModal(false);
  }

  return <dialog ref={dialog} className="td-picker" aria-labelledby="td-picker-heading"
    onCancel={event => {event.preventDefault(); close();}}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div>
      <header>
        <h2 id="td-picker-heading">{ticket.assignee_id ? 'Сменить исполнителя' : 'Назначить исполнителя'}</h2>
        <button aria-label="Закрыть" onClick={close} disabled={updatingAssignee}><X size={20}/></button>
      </header>
      {ticket.assignee_id && <p>Сейчас отвечает {getAssigneeName()}</p>}
      <input autoFocus aria-label="Поиск исполнителя" placeholder="Имя или электронная почта"
        value={searchUser} disabled={updatingAssignee}
        onChange={event => {setSearchUser(event.target.value); select('');}}/>
      <div className="td-people">
        {loadingSupports ? <Loader2 className="animate-spin mx-auto"/> :
          filteredUsers.length === 0 ? <p>{searchUser ? 'Сотрудники не найдены' : 'Нет доступных сотрудников'}</p> :
          filteredUsers.map(person => {
            const current = person.id === ticket.assignee_id;
            const name = person.full_name || person.username || person.email;
            return <button key={person.id} disabled={current || updatingAssignee}
              aria-pressed={selected === person.id} onClick={() => select(person.id)}>
              <b><ProfilePhoto src={person.avatar_url}>{name?.trim().slice(0,1).toUpperCase()}</ProfilePhoto></b>
              <span>{name}{person.id === self && ' (вы)'}
                {name !== person.email && <small>{person.email}</small>}
              </span>
              {current ? <small>Назначен</small> : selected === person.id && <Check size={18}/>}
            </button>;
          })}
      </div>
      <footer>
        {ticket.assignee_id && <button type="button" disabled={updatingAssignee} onClick={()=>handleAssign(null)}>Снять исполнителя</button>}
        <button onClick={close} disabled={updatingAssignee}>Отмена</button>
        <ActionButton disabled={!chosen || updatingAssignee || loadingSupports} onClick={() => chosen && handleAssign(chosen.id)}>
          {updatingAssignee && <Loader2 className="animate-spin" size={16}/>}
          {chosen && chosen.id === self ? 'Назначить себя' : 'Назначить'}
        </ActionButton>
      </footer>
    </div>
  </dialog>;
}
