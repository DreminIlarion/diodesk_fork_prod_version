import { User, FileText, History, Loader2, Download, ChevronDown, ChevronUp, Tag,
  Paperclip as PaperclipIcon, MessageCircle, Archive } from 'lucide-react';
import { CommentForm } from '@/features/comment/CommentForm';
import { CommentItem } from '@/features/comment/CommentItem';
import { HistoryEntry } from '@/entities/history/ui/HistoryEntry';
import { TicketDescriptionContent } from '@/entities/ticket/ui/TicketDescriptionContent';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import { STATUS_LABELS } from '../model/config';

export function TicketTabs({ model }: { model: ReturnType<typeof useTicketDetailModel> & { ticket: NonNullable<ReturnType<typeof useTicketDetailModel>['ticket']> } }) {
  const {
    tabs, setActiveTab, activeTab, commentsTotalItems, setCommentSortOrder,
    commentSortOrder, canWriteInternal, message, setMessage, handleSendMessage, sending,
    messageType, setMessageType, ticket, loadComments, chatContainerRef, handleScroll,
    loadingComments, sortedRootComments, loadingMoreComments, replyingTo, handleReply,
    handleSendReply, handleEditComment, setCommentToDelete, setShowDeleteConfirm,
    replyText, setReplyText, setReplyingTo, getAuthorName, formatRelativeTime,
    getAvatarColor, handleDownload, user, handleReactionUpdated, hasMoreComments,
    openPreview, imagePreviews, getFileIcon, formatFileSize, sortedHistory,
    expandedHistory, formatDate, actorNames, setExpandedHistory, canShowManage,
    canChangeStatus, availableStatuses, getStatusColor, updatingStatus,
    setShowStatusModal, canAssign, loadSupportUsers, setShowAssigneeModal,
    getAssigneeName, canArchive, setShowArchiveConfirm, archiving
  } = model;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--border-color)] overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-3 rounded-t-xl transition-all whitespace-nowrap ${activeTab === tab.id
              ? 'bg-[var(--accent)]/50 text-white border-b-2 border-[var(--accent)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--hover-1)]'
              }`}
          >
            <tab.icon className="w-5 h-5" />
            <span className="text-base font-medium">{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-[var(--hover-1)] text-base">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)]">
        {/* Chat */}
        {activeTab === 'chat' && (
          <div className="flex flex-col">
            <div className="px-6 py-4 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 text-[var(--text-primary)]/60" />
                  <span className="text-[var(--text-primary)] font-medium">
                    {commentsTotalItems}{' '}
                    {commentsTotalItems === 1
                      ? 'комментарий'
                      : commentsTotalItems < 5
                        ? 'комментария'
                        : 'комментариев'}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex gap-1 bg-[var(--hover-1)] rounded-lg p-0.5">
                    {(['newest', 'oldest'] as const).map((order) => (
                      <button
                        key={order}
                        onClick={() => setCommentSortOrder(order)}
                        className={`px-3 py-1.5 text-base rounded-md transition-colors ${commentSortOrder === order
                          ? 'bg-[var(--accent)]/50 text-white'
                          : 'text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60'
                          }`}
                      >
                        {order === 'newest'
                          ? 'Сначала новые'
                          : 'Сначала старые'}
                      </button>
                    ))}
                  </div>
                  {canWriteInternal && (
                    <span className="text-base text-[var(--text-primary)]/40">
                      Внутренние видны только сотрудникам
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 border-b border-[var(--border-color)]">
              <CommentForm
                message={message}
                setMessage={setMessage}
                onSend={handleSendMessage}
                sending={sending}
                messageType={messageType}
                setMessageType={setMessageType}
                canWriteInternal={canWriteInternal}
                onSuccess={() => {
                  if (ticket?.id) loadComments(ticket.id, 1, false);
                }}
              />
            </div>

            <div
              ref={chatContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-6 space-y-5 max-h-[500px]"
            >
              {loadingComments && sortedRootComments.length === 0 ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-8 h-8 text-[var(--text-primary)]/40 animate-spin" />
                </div>
              ) : sortedRootComments.length > 0 ? (
                <>
                  {loadingMoreComments && (
                    <div className="flex justify-center py-2">
                      <Loader2 className="w-6 h-6 text-[var(--text-primary)]/40 animate-spin" />
                    </div>
                  )}

                  {sortedRootComments.map((comment) => (
                    <CommentItem
                      key={comment.id}
                      comment={comment}
                      isReplying={replyingTo === comment.id}
                      onReply={handleReply}
                      onSendReply={handleSendReply}
                      onEditComment={handleEditComment}
                      onDeleteComment={() => {
                        setCommentToDelete(comment.id);
                        setShowDeleteConfirm(true);
                      }}
                      replyText={replyText}
                      setReplyText={setReplyText}
                      replyingTo={replyingTo}
                      setReplyingTo={setReplyingTo}
                      getAuthorName={getAuthorName}
                      formatRelativeTime={formatRelativeTime}
                      getAvatarColor={getAvatarColor}
                      handleDownload={handleDownload}
                      ticketId={ticket.id}
                      currentUser={user}
                      onReactionUpdated={handleReactionUpdated}
                    />
                  ))}

                  {!hasMoreComments && (
                    <div className="text-center py-4 text-base text-[var(--text-primary)]/40">
                      Все комментарии загружены
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-16">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 text-[var(--text-primary)]/20" />
                  <p className="text-[var(--text-primary)]/50 text-lg">
                    Нет комментариев
                  </p>
                  <p className="text-base text-[var(--text-primary)]/40 mt-1">
                    Будьте первым
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Details */}
        {activeTab === 'details' && (
          <div className="p-6 space-y-8">
            <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-3">
                <FileText className="w-5 h-5 text-[var(--text-primary)]/60" /> Описание
              </h3>
              <div className="p-6">
                <TicketDescriptionContent
                  text={ticket.description || 'Описание отсутствует'}
                  className="text-[var(--text-primary)] text-base leading-relaxed"
                />
              </div>
            </div>

            {ticket.tags && ticket.tags.length > 0 && (
              <div>
                <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-3">
                  <Tag className="w-5 h-5 text-[var(--text-primary)]/60" /> Теги
                </h3>
                <div className="flex flex-wrap gap-3">
                  {ticket.tags.map((tag) => (
                    <span
                      key={tag.name}
                      className="px-4 py-2 rounded-xl text-base font-medium"
                      style={{
                        backgroundColor: tag.color
                          ? `${tag.color}20`
                          : 'rgba(255,255,255,0.1)',
                        color: tag.color || '#d1d5db',
                      }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-3">
                <PaperclipIcon className="w-5 h-5 text-[var(--text-primary)]/60" /> Вложения (
                {ticket.attachments?.length || 0})
              </h3>

              {!ticket.attachments?.length ? (
                <div className="text-center py-12 text-[var(--text-primary)]/40 bg-[var(--hover-1)] rounded-2xl">
                  <PaperclipIcon className="w-16 h-16 mx-auto mb-4 opacity-40" />
                  <p className="text-lg">Нет файлов</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ticket.attachments.map((file) => {
                    const isImage = file.mime_type.startsWith('image/');
                    return (
                      <div
                        key={file.id}
                        onClick={() => openPreview(file)}
                        className="bg-[var(--hover-1)] border border-[var(--border-color)] rounded-2xl overflow-hidden group hover:border-[var(--border-color)] transition-all cursor-pointer"
                      >
                        <div className="h-52 bg-zinc-950 flex items-center justify-center relative overflow-hidden">
                          {isImage && imagePreviews[file.id] ? (
                            <img
                              src={imagePreviews[file.id]}
                              alt={file.original_filename}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : isImage ? (
                            <Loader2 className="w-8 h-8 text-[var(--text-primary)]/40 animate-spin" />
                          ) : (
                            <div className="text-6xl text-[var(--text-primary)]/40">
                              {getFileIcon(file.mime_type)}
                            </div>
                          )}

                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                            <p className="text-white text-base line-clamp-2 font-medium">
                              {file.original_filename}
                            </p>
                          </div>
                        </div>

                        <div className="p-3 flex justify-between items-center">
                          <span className="text-base text-[var(--text-primary)]/40">
                            {formatFileSize(file.size_bytes)}
                          </span>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownload(file.id);
                            }}
                            className="p-2 text-[var(--text-primary)]/60 hover:text-[var(--text-primary)] hover:bg-[var(--hover-1)] rounded-xl"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* History */}
        {activeTab === 'history' && (
          <div className="p-6">
            <div className="space-y-5">
              {sortedHistory
                .slice(0, expandedHistory ? undefined : 5)
                .map((entry, i) => (
                  <HistoryEntry
                    key={`${entry.created_at}-${i}`}
                    entry={entry}
                    formatDate={formatDate}
                    actorNames={actorNames}
                  />
                ))}

              {sortedHistory.length > 5 && (
                <button
                  onClick={() => setExpandedHistory(!expandedHistory)}
                  className="flex items-center gap-2 text-[var(--text-primary)]/50 hover:text-[var(--text-primary)]/80 text-base mt-4"
                >
                  {expandedHistory ? (
                    <>
                      <ChevronUp className="w-4 h-4" /> Скрыть
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" /> Показать все (
                      {sortedHistory.length})
                    </>
                  )}
                </button>
              )}

              {sortedHistory.length === 0 && (
                <div className="text-center py-16">
                  <History className="w-20 h-20 mx-auto mb-5 text-[var(--text-primary)]/20" />
                  <p className="text-[var(--text-primary)]/50 text-base">
                    История пуста
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Manage */}
        {activeTab === 'manage' && canShowManage && (
  <div className="p-6">
    <div className="max-w-xl space-y-6">

      <div>
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
    Управление заявкой
        </h2>
        <p className="mt-1 text-sm text-[var(--text-primary)]/40">
    Изменение статуса и ответственного
        </p>
      </div>

      {/* Статус */}
      <div>
        <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
    <label className="text-sm font-medium text-[var(--text-primary)]/60">
      Статус
    </label>

    {canChangeStatus && availableStatuses.length > 0 && (
      <div className="flex items-center gap-2 flex-wrap justify-end">
        <span className="text-sm text-[var(--text-primary)]/45">
          Допустимые:
        </span>
        {availableStatuses.map((s) => (
          <span
            key={s}
            className={`px-2.5 py-1 rounded-md text-sm font-medium border ${getStatusColor(s)}`}
          >
            {STATUS_LABELS[s] || s}
          </span>
        ))}
      </div>
    )}
        </div>

        <button
    type="button"
    disabled={!canChangeStatus || updatingStatus}
    onClick={() => setShowStatusModal(true)}
    className="w-full min-h-[50px] flex items-center justify-between gap-4 px-4 py-3 rounded-xl
               border border-[var(--border-color)] bg-[var(--hover-1)] hover:bg-[var(--hover-2)]
               text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
    <span className="flex items-center gap-3 min-w-0">
      {updatingStatus ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : (
        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${availableStatuses.length ? 'bg-emerald-500' : 'bg-[var(--text-primary)]/25'}`} />
      )}
      <span className="text-base font-medium text-[var(--text-primary)] truncate">
        {STATUS_LABELS[ticket.status || ''] || ticket.status}
      </span>
    </span>
    <ChevronDown className="w-5 h-5 shrink-0 text-[var(--text-primary)]/35" />
        </button>

        {!canChangeStatus && (
    <p className="mt-2 text-sm text-[var(--text-primary)]/35">
      Недостаточно прав для изменения статуса
    </p>
        )}
        {canChangeStatus && availableStatuses.length === 0 && (
    <p className="mt-2 text-sm text-[var(--text-primary)]/35">
      Из текущего статуса нет доступных переходов
    </p>
        )}
      </div>

      {/* Исполнитель */}
      {['open', 'in_progress', 'waiting', 'resolved', 'closed', 'reopened'].includes(ticket.status || '') ? (
        <div>
    <label className="block mb-2 text-sm font-medium text-[var(--text-primary)]/60">
      Исполнитель
    </label>

    <button
      type="button"
      disabled={!canAssign}
      onClick={() => { loadSupportUsers(); setShowAssigneeModal(true); }}
      className="w-full min-h-[50px] flex items-center justify-between gap-4 px-4 py-3 rounded-xl
                 border border-[var(--border-color)] bg-[var(--hover-1)] hover:bg-[var(--hover-2)]
                 text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <span className="flex items-center gap-3 min-w-0">
        <User className="w-5 h-5 text-[var(--text-primary)]/35 shrink-0" />
        <span className={`text-base truncate ${ticket.assignee_id ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-primary)]/35'}`}>
          {ticket.assignee_id ? getAssigneeName() || 'Исполнитель' : 'Не назначен'}
        </span>
      </span>
      <ChevronDown className="w-5 h-5 shrink-0 text-[var(--text-primary)]/35" />
    </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--border-color)] px-4 py-3.5 text-sm text-[var(--text-primary)]/40">
    <User className="w-4 h-4 shrink-0" />
    Исполнитель может быть назначен после перевода заявки в статус «Открыт»
        </div>
      )}

      {/* Дополнительно */}
      <div className="pt-6 border-t border-[var(--border-color)]">
        <p className="mb-3 text-sm font-medium text-[var(--text-primary)]/60">
    Дополнительные действия
        </p>

        {ticket.is_archived ? (
    <div className="flex items-center gap-2 text-sm text-amber-400">
      <Archive className="w-4 h-4" /> Заявка находится в архиве
    </div>
        ) : canArchive() ? (
    <button
      type="button"
      onClick={() => setShowArchiveConfirm(true)}
      disabled={archiving}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-color)]
                 hover:bg-[var(--hover-2)] text-sm text-[var(--text-primary)]/60 hover:text-[var(--text-primary)]
                 transition-colors disabled:opacity-50"
    >
      {archiving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
      Переместить в архив
    </button>
        ) : (
    <p className="text-sm text-[var(--text-primary)]/35">Архивирование недоступно</p>
        )}
      </div>

    </div>
  </div>
)}
      </div>
    </div>
  );
}
