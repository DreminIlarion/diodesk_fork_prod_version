import { DeleteTicketDialog } from '@/entities/ticket/ui/DeleteTicketDialog';
import { useState } from 'react';
import { TicketMessenger } from '@/features/comment/TicketMessenger';
import '@/shared/ui/ticketPage.css';
import { ActionButton } from '@/shared/ui/ActionButton';
import './ticket.css';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Loader2, File, Calendar, Pencil, Archive, Trash2 } from 'lucide-react';
import { ConfirmModal } from '@/shared/ui/ConfirmModal';
import { useTicketDetailModel } from './model/useTicketDetailModel';
import { TicketTabs } from './ui/TicketTabs';
import { TicketSidebar } from './ui/TicketSidebar';
import { StatusField } from './ui/StatusField';
import { AssigneeDialog } from './ui/AssigneeDialog';
import { EditTicketModal } from './ui/EditTicketModal';

/* ═══════════════════════════════════════════════════════════════════
   КОМПОНЕНТ
   ═══════════════════════════════════════════════════════════════════ */
export default function TicketDetailPage() {
  const { ticketNumber } = useParams();
  return <TicketScreen key={ticketNumber}/>;
}

function TicketScreen() {
  const [deleting, setDeleting] = useState(false);
  const model = useTicketDetailModel();
  const {
    loading, ticket, navigate, formatDate, canEdit, user, isStaff, openEditModal,
    setCommentToDelete, setShowDeleteConfirm,
    handleDownload, imagePreviews,
    setShowArchiveConfirm, archiving,
    previewFile, closePreview,
    showAssigneeModal, showEditModal, showDeleteConfirm, commentToDelete,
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
      <div className="td-layout">
        <div className="td-main">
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
                  {model.activeTab !== 'manage' && <StatusField compact key={ticket.status} model={{...model,ticket}}/>}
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

            <div className="td-actions">
              {user?.roles?.includes('admin') && <>
                <button type="button" title="Удалить навсегда" aria-label="Удалить навсегда"
                  className="rounded-xl p-3 text-[var(--text-secondary)] hover:bg-[var(--hover-1)] hover:text-[var(--accent)]"
                  onClick={() => setDeleting(true)}><Trash2 size={18}/></button>
                {deleting && <DeleteTicketDialog ticket={ticket} onClose={() => setDeleting(false)}
                  onDeleted={() => navigate('/tickets', { replace: true })}/>}
              </>}
              {user && !user.counterparty_id && <TicketMessenger key={ticket.id} ticket={ticket} />}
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
          <TicketTabs model={{ ...model, ticket }} />
        </div>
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

      {showAssigneeModal && <AssigneeDialog model={{...model, ticket}}/>}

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
