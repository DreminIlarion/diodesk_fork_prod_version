import '@/shared/ui/ticketPage.css';
import { ActionButton } from '@/shared/ui/ActionButton';
import './ticket.css';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, User, Loader2, File, Calendar, X, Search, Pencil, Archive, Check } from 'lucide-react';
import { ConfirmModal } from '@/shared/ui/ConfirmModal';
import { useTicketDetailModel } from './model/useTicketDetailModel';
import { TicketFeedback } from './ui/TicketFeedback';
import { TicketTabs } from './ui/TicketTabs';
import { TicketSidebar } from './ui/TicketSidebar';
import { STATUS_LABELS } from './model/config';
import { getRoleLabel } from './lib/helpers';
import { EditTicketModal } from './ui/EditTicketModal';

/* ═══════════════════════════════════════════════════════════════════
   КОМПОНЕНТ
   ═══════════════════════════════════════════════════════════════════ */
export default function TicketDetailPage() {
  const { ticketNumber } = useParams();
  return <TicketScreen key={ticketNumber}/>;
}

function TicketScreen() {
  const model = useTicketDetailModel();
  const {
    loading, ticket, navigate, formatDate, canEdit, user, isStaff, openEditModal,
    feedbackBannerState, existingFeedback, setCommentToDelete, setShowDeleteConfirm,
    handleDownload, imagePreviews, availableStatuses, updatingStatus,
    setShowStatusModal, setShowAssigneeModal, setShowArchiveConfirm, archiving,
    previewFile, closePreview, showStatusModal, allStatuses, handleStatusChange,
    showAssigneeModal, updatingAssignee, searchUser, setSearchUser, loadingSupports,
    filteredUsers, handleAssign, showEditModal, showDeleteConfirm, commentToDelete,
    handleDeleteComment, showArchiveConfirm, handleArchive
  } = model;

  /* ═══════════════════════════════════════════════════════════════════
     RENDER GUARDS
     ═══════════════════════════════════════════════════════════════════ */

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="w-12 h-12 text-[var(--accent)] animate-spin" />
    </div>
  );

  if (!ticket) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-[var(--text-primary)]/50 text-base mb-4">Заявка не найдена</p>
        <Link to="/tickets" className="px-6 py-3 bg-[var(--hover-1)] rounded-xl text-[var(--text-primary)]">Вернуться</Link>
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════════════════════
     JSX
     ═══════════════════════════════════════════════════════════════════ */

  return (
    <div className="td-page" data-tab={model.activeTab}>
      <header className="td-title">
            <div className="flex items-start gap-4 min-w-0">
              <button
                aria-label="Назад" onClick={() => navigate(-1)}
                className="p-3 rounded-xl hover:bg-[var(--hover-1)] text-[var(--text-primary)]/60 hover:text-[var(--text-primary)] transition-all mt-1 shrink-0"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-3 mb-3 flex-wrap">
                  <span className="td-code">Заявка #{ticket.number}</span>
                  <span className={`td-state border ${model.getStatusColor(ticket.status)}`}>{STATUS_LABELS[ticket.status] ?? ticket.status}</span>
                  {ticket.is_archived && (
                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-base font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
                      <Archive className="w-4 h-4" /> Архив
                    </span>
                  )}
                </div>

                <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-3 break-words">
                  {ticket.title}
                </h1>

                <div className="td-dates flex flex-wrap items-center gap-6 text-base text-[var(--text-primary)]/40">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Создана: {formatDate(ticket.created_at)}
                  </div>

                  {ticket.closed_at && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Закрыта: {formatDate(ticket.closed_at)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* actions справа */}
            <div className="flex items-center gap-2 shrink-0">
              {!ticket.is_archived &&
                canEdit &&
                (user?.id === ticket.created_by ||
                  user?.id === ticket.reporter_id ||
                  isStaff) && (
                  <ActionButton variant="edit" aria-label="Редактировать заявку" title="Редактировать заявку" className="ticket-edit"
                    onClick={openEditModal}
                  >
                    <Pencil size={16} />
                    <span className="hidden sm:inline">Редактировать</span>
                  </ActionButton>
                )}
            </div>
      </header>
      <div className="td-layout">
        <div className="min-w-0 space-y-5">
          <TicketTabs model={{ ...model, ticket }} />
          {feedbackBannerState === 'show' && !existingFeedback && (
            <TicketFeedback model={model} />
          )}
        </div>
        {/* RIGHT SIDEBAR */}
        <TicketSidebar model={{ ...model, ticket }} />
      </div>

      {/* Превью файла */}
      {previewFile && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--bg-primary)]/95 p-4"
          onClick={closePreview}
        >
          <div
            className="bg-zinc-900 rounded-3xl w-full max-w-5xl max-h-[95vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center px-6 py-4 border-b border-[var(--border-color)]">
              <div className="text-lg font-medium text-white truncate pr-8">
                {previewFile.original_filename}
              </div>
              <button
                onClick={closePreview}
                className="text-white/50 hover:text-white/90 text-3xl"
              >
                ×
              </button>
            </div>

            <div className="flex-1 flex items-center justify-center bg-[var(--bg-primary)] p-6 overflow-auto">
              {previewFile.mime_type.startsWith('image/') ? (
                <img
                  src={imagePreviews[previewFile.id] || ''}
                  alt=""
                  className="max-h-[80vh] max-w-full object-contain rounded-2xl"
                />
              ) : (
                <div className="text-center">
                  <File className="w-24 h-24 mx-auto mb-6 text-[var(--text-primary)]/40" />
                  <p className="text-2xl text-[var(--text-primary)] mb-3">
                    Предпросмотр недоступен
                  </p>
                  <button
                    onClick={() => handleDownload(previewFile.id)}
                    className="mt-6 px-10 py-3.5 bg-[var(--accent)]/50 hover:bg-[var(--accent)]/80 rounded-2xl text-white font-medium"
                  >
                    Скачать
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Модалка смены статуса */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !updatingStatus && setShowStatusModal(false)}
          />
          <div
            className="relative w-full max-w-md max-h-[80vh] flex flex-col bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
            style={{ boxShadow: 'var(--shadow-lg)' }}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">Изменить статус</h2>
                <p className="text-sm text-[var(--text-primary)]/40 mt-0.5">#{ticket.number}</p>
              </div>
              <button
                onClick={() => setShowStatusModal(false)}
                disabled={updatingStatus}
                className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-1">
              {allStatuses.map((status) => {
                const isCurrent = ticket.status === status;
                const isAvailable = availableStatuses.includes(status);

                return (
                  <button
                    key={status}
                    type="button"
                    disabled={isCurrent || !isAvailable || updatingStatus}
                    onClick={() => handleStatusChange(status)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-colors
                ${isCurrent
                        ? 'bg-[var(--hover-2)]'
                        : isAvailable
                          ? 'hover:bg-[var(--hover-2)] cursor-pointer'
                          : 'cursor-not-allowed'
                      }`}
                  >
                    <span className="w-5 flex justify-center shrink-0">
                      {isCurrent ? (
                        <Check className="w-4 h-4 text-[var(--accent)]" />
                      ) : isAvailable ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      ) : null}
                    </span>

                    <span
                      className={`flex-1 text-base ${isCurrent
                        ? 'font-semibold text-[var(--text-primary)]'
                        : isAvailable
                          ? 'font-medium text-[var(--text-primary)]'
                          : 'text-[var(--text-primary)]/25'
                        }`}
                    >
                      {STATUS_LABELS[status] || status}
                    </span>

                    {isCurrent && (
                      <span className="text-xs text-[var(--text-primary)]/35">Текущий</span>
                    )}
                    {isAvailable && updatingStatus && (
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--text-primary)]/30" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end px-6 py-4 border-t border-[var(--border-color)] bg-[var(--hover-1)] flex-shrink-0">
              <button
                onClick={() => setShowStatusModal(false)}
                disabled={updatingStatus}
                className="px-5 py-2.5 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/70 text-base"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модалка назначения исполнителя */}
      {showAssigneeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowAssigneeModal(false)}
          />
          <div
            className="relative w-full max-w-lg max-h-[80vh] flex flex-col bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
            style={{ boxShadow: 'var(--shadow-lg)' }}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  {ticket.assignee_id
                    ? 'Изменить исполнителя'
                    : 'Назначить исполнителя'}
                </h2>
                <p className="text-sm text-[var(--text-primary)]/40 mt-0.5">
                  #{ticket.number}
                </p>
              </div>
              <button
                onClick={() => setShowAssigneeModal(false)}
                disabled={updatingAssignee}
                className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-6">
              <div className="relative mb-4">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-primary)]/40" />
                <input
                  autoFocus aria-label="Поиск исполнителя"
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  placeholder="Поиск по имени, email..."
                  className="w-full pl-12 pr-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]/30 text-base"
                />
              </div>

              {loadingSupports ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-8 h-8 text-[var(--text-primary)]/40 animate-spin" />
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8 text-[var(--text-primary)]/40">
                  <User className="w-12 h-12 mx-auto mb-3 opacity-40" />
                  <p>{searchUser.trim() ? "Сотрудники не найдены" : "Нет сотрудников для назначения"}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((emp) => (
                    <button
                      key={emp.id}
                      disabled={updatingAssignee || ticket.assignee_id === emp.id}
                      aria-pressed={ticket.assignee_id === emp.id}
                      onClick={() => handleAssign(emp.id)}
                      className="td-candidate w-full flex items-center gap-3 p-4 rounded-xl hover:bg-[var(--hover-1)] border border-[var(--border-color)] transition-colors text-left"
                    >
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-700 to-red-800 flex items-center justify-center flex-shrink-0">
                        {(emp.full_name || emp.username || emp.email || "?").trim().slice(0,1).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <p className="text-[var(--text-primary)] font-medium text-base truncate">
                            {emp.full_name || emp.username || emp.email}
                          </p>

                          {emp.id === user?.id && (
                            <span className="
      shrink-0
      px-2 py-0.5
      rounded-md
      bg-emerald-500/10
      border border-emerald-500/20
      text-emerald-500
      text-xs font-medium
    ">
                              Вы
                            </span>
                          )}
                        </div>
                        <p className="text-[var(--text-primary)]/40 text-sm truncate">
                          {emp.email}
                        </p>
                        {emp.roles && emp.roles.length > 0 && (
                          <p className="text-[11px] text-[var(--text-primary)]/25 mt-0.5">
                            {emp.roles.map((r) => getRoleLabel(r)).join(', ')}
                          </p>
                        )}
                      </div>
                      {ticket.assignee_id === emp.id && (
                        <div className="flex items-center gap-1.5 text-[var(--success)] shrink-0">
                          <Check className="w-4 h-4" />
                          <span className="text-xs font-medium">
                            Назначен
                          </span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--hover-1)] flex-shrink-0">
              <button
                onClick={() => setShowAssigneeModal(false)}
                disabled={updatingAssignee}
                className="px-5 py-2.5 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/70 text-base"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модалка редактирования */}
      {showEditModal && (
        <EditTicketModal model={{ ...model, ticket }} />
      )}

      {/* Подтверждение удаления комментария */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setCommentToDelete(null);
        }}
        onConfirm={() => {
          if (commentToDelete) handleDeleteComment(commentToDelete);
          setShowDeleteConfirm(false);
          setCommentToDelete(null);
        }}
        title="Удалить комментарий"
        message="Это действие нельзя отменить."
        confirmText="Удалить"
        cancelText="Отмена"
        type="danger"
      />

      {/* Подтверждение архивирования */}
      <ConfirmModal
        isOpen={showArchiveConfirm}
        onClose={() => setShowArchiveConfirm(false)}
        onConfirm={handleArchive}
        title="Архивировать заявку"
        message={`Заявка «${ticket.title}» будет перемещена в архив.`}
        confirmText={archiving ? 'Архивируем...' : 'Архивировать'}
        cancelText="Отмена"
        type="warning"
      />
    </div>
  );
}
