import { DeleteTicketDialog } from '@/entities/ticket/ui/DeleteTicketDialog';
import { useState } from 'react';
import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import { CopyValue } from '@/shared/ui/CopyValue';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { useAuthStore } from '@/entities/session/model/authStore';
import { Plus, ChevronRight, Loader2, User, X, ChevronDown, Check, FolderOpen, UserCheck,
  MoreVertical, Archive, Copy, Trash2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTicketActionsModel } from '../model/useTicketActionsModel';

export function TicketActions(props: Parameters<typeof useTicketActionsModel>[0]) {
  const admin = useAuthStore(state => state.user?.roles?.includes('admin'));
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
            className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >


            {/* ============================================================ */}
            {/* Скопировать ссылку */}
            {/* ============================================================ */}

            <div className="py-1.5">
              <CopyValue value={window.location.origin+'/tickets/'+ticket.number} label="Скопировать ссылку" className="w-full px-4 py-3 text-sm">
                <span className="flex-1 text-left">Скопировать ссылку</span>
              </CopyValue>
            </div>

                              <div className="py-1.5">
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  handleCopyTicket();
                }}
                className="
                  flex w-full items-center gap-3
                  px-4 py-3
                  text-left text-sm
                  text-[var(--text-primary)]/80
                  transition-colors
                  hover:bg-[var(--hover-1)]
                "
              >
                <Copy size={16} className="shrink-0 text-[var(--text-primary)]/40" />
                <span>Скопировать заявку</span>
              </button>
            </div>

            <div className="mx-3 h-px bg-[var(--border-color)]" />
            {/* ============================================================ */}
            {showTasks && <>
            {/* Задачи */}
            {/* ============================================================ */}

            <div className="py-1.5">
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  closeMenu();
                  navigate(`/tasks?ticket_id=${ticket.id}`);
                }}
                className="
                  flex w-full items-center gap-3
                  px-4 py-3
                  text-left text-sm
                  text-[var(--text-primary)]/80
                  transition-colors
                  hover:bg-[var(--hover-1)]
                "
              >
                <FolderOpen size={16} className="shrink-0 text-[var(--text-primary)]/40" />
                <span>Посмотреть задачи по заявке</span>
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  closeMenu();
                  navigate(`/tasks/new?ticket_id=${ticket.id}`, { state: { origin: 'ticket' } });
                }}
                className="
                  flex w-full items-center gap-3
                  px-4 py-3
                  text-left text-sm
                  text-[var(--text-primary)]/80
                  transition-colors
                  hover:bg-[var(--hover-1)]
                "
              >
                <Plus size={16} className="shrink-0 text-[var(--accent)]" />
                <span>Создать задачу на основании</span>
              </button>
            </div>

            <div className="mx-3 h-px bg-[var(--border-color)]" />

            </>}
            {/* ============================================================ */}
            {/* Статус */}
            {/* ============================================================ */}

            <div className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]/40">
              Изменить статус
            </div>

            <div className="px-2 pb-2">
              {availableStatuses.length === 0 ? (
                <p className="px-2 py-2 text-sm text-[var(--text-primary)]/30">Нет доступных переходов</p>
              ) : (
                availableStatuses.map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={updatingStatus}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      handleStatusChange(status);
                    }}
                    className="
                      group/status
                      flex w-full items-center gap-3
                      rounded-lg px-3 py-2.5
                      border border-transparent
                      text-left text-sm
                      text-[var(--text-primary)]/75
                      cursor-pointer
                      transition-all duration-150
                      hover:bg-[var(--hover-2)]
                      hover:border-[var(--border-color)]
                      hover:text-[var(--text-primary)]
                      disabled:opacity-50
                      disabled:cursor-not-allowed
                    "
                  >
                    <TicketBadge kind="status" value={status} compact/>

                    {updatingStatus ? (
                      <Loader2 size={14} className="animate-spin shrink-0" />
                    ) : (
                      <ChevronRight
                        size={14}
                        className="shrink-0 opacity-20 transition-all duration-150 group-hover/status:opacity-70 group-hover/status:translate-x-0.5"
                      />
                    )}
                  </button>
                ))
              )}
            </div>

            <div className="mx-3 h-px bg-[var(--border-color)]" />

            {/* ============================================================ */}
            {/* Исполнитель */}
            {/* ============================================================ */}

            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setShowAssigneeMenu((v) => !v);
              }}
              className="
                flex w-full items-center
                justify-between gap-3
                px-4 py-3
                text-left text-sm
                text-[var(--text-primary)]/80
                transition-colors
                hover:bg-[var(--hover-1)]
              "
            >
              <span className="flex min-w-0 items-center gap-3">
                <UserCheck size={16} className="shrink-0 text-[var(--text-primary)]/40" />
                <span>Исполнитель</span>
              </span>

              <ChevronDown
                size={16}
                className={`
                  shrink-0
                  text-[var(--text-primary)]/40
                  transition-transform
                  ${showAssigneeMenu ? 'rotate-180' : ''}
                `}
              />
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

            <div className="mx-3 h-px bg-[var(--border-color)]" />

            {/* ============================================================ */}
            {/* Архив */}
            {/* ============================================================ */}

            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();

                closeMenu();
                setShowArchiveConfirm(true);
              }}
              className="
                flex w-full items-center gap-3
                px-4 py-3
                text-left text-sm
                text-[var(--text-primary)]/80
                transition-colors
                hover:bg-[var(--hover-1)]
              "
            >
              <Archive size={16} className="shrink-0 text-[var(--text-primary)]/40" />
              <span>В архив</span>
            </button>
            {admin && <button type="button" className="flex w-full items-center gap-3 px-4 py-3 text-sm text-[var(--accent)] hover:bg-[var(--hover-1)]"
              onClick={() => { closeMenu(); setDeleting(true); }}>
              <Trash2 size={16}/>Удалить навсегда
            </button>}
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
