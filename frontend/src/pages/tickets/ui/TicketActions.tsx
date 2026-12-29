import { DeleteTicketDialog } from '@/entities/ticket/ui/DeleteTicketDialog';
import { useState } from 'react';
import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import { CopyValue } from '@/shared/ui/CopyValue';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useAuthStore } from '@/entities/session/model/authStore';
import { Plus, ChevronRight, Loader2, User, X, ChevronDown, Check, FolderOpen, UserCheck,
  MoreVertical, Archive, FilePlus2, Link2, Hash, Trash2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTicketActionsModel } from '../model/useTicketActionsModel';

export function TicketActions(props: Parameters<typeof useTicketActionsModel>[0]) {
  const user = useAuthStore(state => state.user);
  const roles = user?.roles ?? [];
  const admin = roles.includes('admin');
  const staff = roles.some(role=>['admin','support_manager','support_agent'].includes(role));
  const canAssign = staff && ['open','waiting','resolved','in_progress','reopened'].includes(props.ticket.status);
  const canTransition = staff || (roles.includes('executor') && ['open','in_progress','waiting','resolved'].includes(props.ticket.status));
  const [deleting, setDeleting] = useState(false);
  const showTasks = useAuthStore(state => canViewTasks(state.user));
  const {
    ref, buttonRef, open, handleToggleMenu, menuRef, menuStyle,
    handleCopyTicket, closeMenu, navigate, ticket, availableStatuses, updatingStatus,
    handleStatusChange, setShowAssigneeMenu, showAssigneeMenu, loadingUsers,
    updatingAssignee, handleAssigneeChange, supportUsers, setShowArchiveConfirm,
    showArchiveConfirm, archiving, handleArchive
  } = useTicketActionsModel(props);

  return (
    <>
      <div ref={ref} className="relative">
        <button
          ref={buttonRef}
          type="button"
          aria-label="Действия с заявкой"
          aria-expanded={open}
          title="Действия с заявкой"
          onClick={handleToggleMenu}
          className="
            rounded-lg p-2
            text-[var(--text-primary)]/90
            transition-colors
            hover:bg-[var(--hover-2)]
            hover:text-[var(--text-primary)]
          "
        >
          <MoreVertical size={20} />
        </button>
      </div>

      {admin && deleting && <DeleteTicketDialog ticket={ticket} onClose={() => setDeleting(false)}/>}
      {/* MENU (PORTAL) */}
      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={
              menuStyle ?? {
                position: 'fixed',
                top: -9999,
                left: -9999,
                width: 270,
                zIndex: 2500,
              }
            }
            className="tb-popup"
            role="group" aria-label="Действия с заявкой"
            onClick={event => event.stopPropagation()}
            onKeyDown={event=>{
              if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
              event.preventDefault();
              const choices = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
              const index = choices.indexOf(document.activeElement as HTMLButtonElement);
              choices[(index+(event.key==='ArrowDown'?1:-1)+choices.length)%choices.length]?.focus();
            }}
          >
            <div className="tb-popup-head">
              <strong>Заявка #{ticket.number}</strong>
              <button type="button" aria-label="Закрыть меню" onClick={()=>{closeMenu();buttonRef.current?.focus({preventScroll:true});}}><X size={17}/></button>
            </div>
            <div className="tb-group">
              <CopyValue icon={<Hash size={17}/>} value={ticket.number} label="Скопировать номер заявки">Скопировать номер</CopyValue>
              <CopyValue icon={<Link2 size={17}/>} value={window.location.origin+'/tickets/'+encodeURIComponent(ticket.number)} label="Скопировать ссылку">Скопировать ссылку</CopyValue>
            </div>
            <div className="tb-group">
              <button type="button" onClick={handleCopyTicket}><FilePlus2 size={17}/>Новая заявка по образцу</button>
              {!canTransition && ticket.status==='resolved' &&
                <button type="button" onClick={()=>{closeMenu();navigate('/tickets/'+ticket.number);}}><Check size={17}/>Посмотреть решение</button>}
            </div>
            {showTasks && <div className="tb-group">
              <button type="button" onClick={()=>{closeMenu();navigate('/tasks?ticket_id='+ticket.id);}}>
                <FolderOpen size={17}/>Задачи по заявке
              </button>
              <button type="button" onClick={()=>{closeMenu();navigate('/tasks/new?ticket_id='+ticket.id,{state:{origin:'ticket'}});}}>
                <Plus size={17}/>Создать задачу
              </button>
            </div>}
            {canTransition && availableStatuses.length>0 && <div className="tb-group">
              <div className="tb-caption">Перевести в статус</div>
              {availableStatuses.map(status=>
                <button key={status} type="button" disabled={updatingStatus} onClick={()=>handleStatusChange(status)}>
                  <TicketBadge kind="status" value={status} compact/>
                  {updatingStatus ? <Loader2 size={15} className="ml-auto animate-spin"/> : <ChevronRight className="ml-auto" size={16}/>}
                </button>)}
            </div>}
            {canAssign && <div className="tb-group">
              <button type="button" aria-expanded={showAssigneeMenu} onClick={()=>setShowAssigneeMenu(v=>!v)}>
                <UserCheck size={17}/>{ticket.assignee?'Изменить исполнителя':'Назначить исполнителя'}
                <ChevronDown size={16} className={showAssigneeMenu?'ml-auto rotate-180':'ml-auto'}/>
              </button>
            {showAssigneeMenu && (
              <div className="max-h-[170px] overflow-y-auto overscroll-contain border-t border-[var(--border-color)] bg-[var(--hover-1)]/50 py-1">
                {loadingUsers ? (
                  <div className="flex justify-center py-3">
                    <Loader2 size={16} className="animate-spin text-[var(--text-primary)]/40" />
                  </div>
                ) : (
                  <>
                    {ticket.assignee?.id && ['open','waiting','resolved','in_progress','reopened'].includes(ticket.status) && <button
                      type="button"
                      disabled={updatingAssignee}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        handleAssigneeChange(null);
                      }}
                      className="
                        flex w-full items-center gap-3
                        px-4 py-2.5
                        text-left text-sm
                        text-[var(--text-primary)]/70
                        transition-colors
                        hover:bg-[var(--hover-2)]
                        disabled:opacity-50
                      "
                    >
                      <X size={14} className="shrink-0 text-[var(--text-primary)]/40" />
                      <span>Снять исполнителя</span>
                    </button>}

                    {supportUsers.map((staffUser) => (
                      <button
                        key={staffUser.id}
                        type="button"
                        disabled={updatingAssignee}
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          handleAssigneeChange(staffUser.id);
                        }}
                        className="
                          flex w-full items-center gap-3
                          px-4 py-2.5
                          text-left text-sm
                          text-[var(--text-primary)]/70
                          transition-colors
                          hover:bg-[var(--hover-2)]
                          disabled:opacity-50
                        "
                      >
                        <User size={14} className="shrink-0 text-[var(--text-primary)]/40" />
                        <span className="min-w-0 flex-1 truncate">
                          {staffUser.full_name || staffUser.username || staffUser.email}
                        </span>

                        {ticket.assignee?.id === staffUser.id && (
                          <Check size={14} className="ml-auto shrink-0 text-[var(--success)]" />
                        )}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}

            </div>}
            {staff && <div className="tb-group">
              <button type="button" onClick={()=>{closeMenu();setShowArchiveConfirm(true);}}>
                <Archive size={16}/>В архив
              </button>
              {admin && <button type="button" className="tb-delete" onClick={()=>{closeMenu();setDeleting(true);}}>
                <Trash2 size={16}/>Удалить навсегда
              </button>}
            </div>}
          </div>,
          document.body,
        )}

      {/* ================================================================== */}
      {/* Подтверждение архива (как у тебя, fixed и так поверх всего) */}
      {/* ================================================================== */}

      {showArchiveConfirm && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (!archiving) setShowArchiveConfirm(false);
          }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          <div
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <div className="p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10">
                <Archive className="h-6 w-6 text-amber-500" />
              </div>

              <h3 className="mb-2 text-lg font-bold text-[var(--text-primary)]">Переместить в архив?</h3>

              <p className="text-sm text-[var(--text-primary)]/50">
                Заявка{' '}
                <span className="font-mono text-[var(--accent)]">{ticket.number}</span>{' '}
                будет скрыта из основного списка
              </p>
            </div>

            <div className="flex border-t border-[var(--border-color)]">
              <button
                type="button"
                disabled={archiving}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setShowArchiveConfirm(false);
                }}
                className="flex-1 py-3.5 text-sm font-medium text-[var(--text-primary)]/60 transition-colors hover:bg-[var(--hover-1)] disabled:opacity-50"
              >
                Отмена
              </button>

              <button
                type="button"
                disabled={archiving}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  handleArchive();
                }}
                className="flex flex-1 items-center justify-center gap-2 border-l border-[var(--border-color)] py-3.5 text-sm font-semibold text-amber-500 transition-colors hover:bg-amber-500/10 disabled:opacity-50"
              >
                {archiving ? <Loader2 size={16} className="animate-spin" /> : <Archive size={16} />}
                В архив
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
