import { Fragment } from "react";
import { User, FileText, History, Loader2, Download, ChevronDown, ChevronUp, Tag,
  Paperclip as PaperclipIcon, MessageCircle, Archive } from 'lucide-react';
import { TicketChat } from './TicketChat';
import { HistoryEntry } from '@/entities/history/ui/HistoryEntry';
import { TicketDescriptionContent } from '@/entities/ticket/ui/TicketDescriptionContent';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import { STATUS_LABELS } from '../model/config';

export function TicketTabs({ model }: { model: ReturnType<typeof useTicketDetailModel> & { ticket: NonNullable<ReturnType<typeof useTicketDetailModel>['ticket']> } }) {
  const {
    tabs, setActiveTab, activeTab, ticket, handleDownload,
    openPreview, imagePreviews, getFileIcon, formatFileSize, sortedHistory,
    expandedHistory, actorNames, setExpandedHistory, canShowManage,
    canChangeStatus, availableStatuses, updatingStatus,
    setShowStatusModal, canAssign, loadSupportUsers, setShowAssigneeModal,
    getAssigneeName, canArchive, setShowArchiveConfirm, archiving
  } = model;

  return (
    <div className="td-tabs">
      <div className="td-switch" role="group" aria-label="Разделы заявки">
        {tabs.map(({id, icon:Icon, label, count}) =>
          <button key={id} aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>
            <Icon size={17}/>{label}{!!count && <b>{count}</b>}
          </button>)}
      </div>
      <div className="td-panel">
        <TicketChat model={model}/>
        {/* Details */}
        {activeTab === 'details' && (
          <div className="td-description space-y-6">
            <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-3">
                <FileText className="w-5 h-5 text-[var(--text-primary)]/60" /> Описание
              </h3>
              <div className="td-text">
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

            {!!ticket.attachments?.length && <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-3">
                <PaperclipIcon className="w-5 h-5 text-[var(--text-primary)]/60" /> Вложения (
                {ticket.attachments?.length || 0})
              </h3>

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
            </div>}
            <button className="td-discuss" onClick={() => setActiveTab('chat')}>
              <MessageCircle size={18}/>Перейти в чат
            </button>
          </div>
        )}

        {/* History */}
        {activeTab === 'history' && (
          <div className="p-6">
            <div className="td-timeline">
              {sortedHistory
                .slice(0, expandedHistory ? undefined : 5)
                .map((entry, i) => (
                  <Fragment key={`${entry.occurred_on}-${i}`}>
                  {(i === 0 || new Date(sortedHistory[i-1].occurred_on).toDateString() !== new Date(entry.occurred_on).toDateString()) &&
                    <h3>{new Date(entry.occurred_on).toLocaleDateString('ru-RU',{day:'numeric', month:'long',year:'numeric'})}</h3>}
                  <HistoryEntry
                    entry={entry}
                    formatDate={date => new Date(date).toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'})}
                    actorNames={actorNames}
                  />
                  </Fragment>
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
    <div className="td-management">
      {/* Статус */}
      <div>
        <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
    <label className="text-sm font-medium text-[var(--text-primary)]/60">
      Статус заявки
    </label>

        </div>

        <button
    type="button"
    disabled={!canChangeStatus || updatingStatus || !availableStatuses.length}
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
    <p className="mt-2 text-sm text-[var(--text-secondary)]">
      Недостаточно прав для изменения статуса
    </p>
        )}
        {canChangeStatus && availableStatuses.length === 0 && (
    <p className="mt-2 text-sm text-[var(--text-secondary)]">
      Нет доступных переходов
    </p>
        )}
      </div>

      {/* Исполнитель */}
      {canAssign || ticket.assignee_id ? (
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
    Назначение исполнителя недоступно для этой заявки
        </div>
      )}

      {/* Дополнительно */}
      <div className="pt-6 border-t border-[var(--border-color)]">
        <p className="mb-3 text-sm font-medium text-[var(--text-primary)]/60">
    Архив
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
    <p className="text-sm text-[var(--text-secondary)]">Архивирование недоступно</p>
        )}
      </div>

    </div>
  </div>
)}
      </div>
    </div>
  );
}
