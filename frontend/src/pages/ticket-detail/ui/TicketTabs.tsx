import './nextStep.css';
import { TicketProcess } from './TicketProcess';
import { TicketFeedback } from './TicketFeedback';
import { StatusConfirmation } from './StatusConfirmation';
import { useState, Fragment, type CSSProperties } from "react";
import { FileText, History, Loader2, Download, ChevronDown, ChevronUp, Tag,
  Paperclip as PaperclipIcon, MessageCircle } from 'lucide-react';
import { TicketChat } from './TicketChat';
import { HistoryEntry } from '@/entities/history/ui/HistoryEntry';
import { TicketDescriptionContent } from '@/entities/ticket/ui/TicketDescriptionContent';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import { TicketManagement } from './TicketManagement';

export function TicketTabs({ model }: { model: ReturnType<typeof useTicketDetailModel> & { ticket: NonNullable<ReturnType<typeof useTicketDetailModel>['ticket']> } }) {
  const {
    tabs, setActiveTab, activeTab, ticket, handleDownload,
    openPreview, imagePreviews, getFileIcon, formatFileSize, sortedHistory,
    expandedHistory, actorNames, setExpandedHistory, canShowManage,
  } = model;

  const [decision, decide] = useState('');
  const canRate = (status: string) => model.user?.roles?.some(r => ['admin','customer','customer_admin'].includes(r)) && status === 'closed' && model.user?.id &&
    (ticket.created_by === model.user.id || ticket.reporter_id === model.user.id);

  return (
    <div className="td-tabs">
      <div className="td-switch" role="group" aria-label="Разделы заявки">
        {tabs.map(({id, icon:Icon, label, count}) =>
          <button key={id} aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>
            <Icon size={17}/>{label}{!!count && <b>{count}</b>}
          </button>)}
      </div>
      {!model.isStaff && activeTab==='details' && !ticket.is_archived && <section className="td-next">
        {ticket.status==='resolved' && model.availableStatuses.includes('closed') ? <>
          <strong>Поддержка предложила решение. Всё работает?</strong>
          <div><button onClick={()=>decide('closed')}>Да, закрыть и оценить</button>
          <button onClick={()=>decide('reopened')}>Нет, вернуть в работу</button>
          <button onClick={()=>setActiveTab('chat')}>Открыть чат</button></div>
          {model.availableStatuses.includes(decision) && <StatusConfirmation model={model} target={decision} onClose={()=>decide('')}/>}
        </> : ticket.status==='waiting' ? <>
          <strong>Поддержка ждёт вашего ответа</strong>
          <button onClick={()=>setActiveTab('chat')}>Ответить в чате</button>
        </> : <span>{({
          new:'Заявка получена. Поддержка проверит данные.',
          pending_approval:'Заявка на согласовании у поддержки. От вас пока ничего не требуется.',
          open:'Заявка согласована. Поддержка готовится начать работу.',
          in_progress:'Поддержка работает над заявкой. Уточнения можно отправить в чат.',
          paused:'Работа на паузе. Поддержка сообщит о возобновлении.',
          reopened:'Заявка возвращена поддержке. Напишите в чате, что осталось исправить.',
        } as Record<string,string>)[ticket.status]}</span>}
      </section>}
      {model.user && canRate(ticket.status) &&
        <TicketFeedback key={ticket.id + model.user.id} ticketId={ticket.id} authorId={model.user.id}
          visible={activeTab === 'details'}/>}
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
                      className="td-tag px-4 py-2 rounded-xl text-base font-medium"
                      style={{
                        backgroundColor: tag.color
                          ? `${tag.color}20`
                          : 'rgba(255,255,255,0.1)',
                        '--tag-color': tag.color || '#d1d5db',
                      } as CSSProperties}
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
                        onClick={() => { if (!isImage || imagePreviews[file.id]) openPreview(file); }}
                        className="bg-[var(--hover-1)] border border-[var(--border-color)] rounded-2xl overflow-hidden group hover:border-[var(--border-color)] transition-all cursor-pointer"
                      >
                        <div className="h-52 bg-zinc-950 flex items-center justify-center relative overflow-hidden">
                          {isImage && imagePreviews[file.id] ? (
                            <img
                              src={imagePreviews[file.id]}
                              alt={file.original_filename}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : model.previewErrors[file.id] ? (
                            <span role="status" className="px-4 pb-8 text-center text-sm text-zinc-200">
                              {model.previewErrors[file.id]}
                            </span>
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
            <TicketProcess actorNames={actorNames} ticket={ticket} history={sortedHistory} onHistory={()=>setActiveTab('history')}/>
            <button className="td-discuss" onClick={() => setActiveTab('chat')}>
              <MessageCircle size={18}/>Перейти к обсуждению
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

        {activeTab === 'manage' && canShowManage && (
          <TicketManagement key={ticket.status} model={model}/>
        )}
      </div>
    </div>
  );
}
