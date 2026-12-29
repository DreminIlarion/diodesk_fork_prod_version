import { isCustomerParticipant } from '@/entities/ticket/customer';
import { AttachmentGallery } from '@/entities/attachment/AttachmentGallery';
import './nextStep.css';
import { TicketProcess } from './TicketProcess';
import { TicketFeedback } from './TicketFeedback';
import { StatusConfirmation } from './StatusConfirmation';
import { useState, Fragment, type CSSProperties } from "react";
import { FileText, History, ChevronDown, ChevronUp, Tag,
  Paperclip as PaperclipIcon, MessageCircle } from 'lucide-react';
import { TicketChat } from './TicketChat';
import { HistoryEntry } from '@/entities/history/ui/HistoryEntry';
import { TicketDescriptionContent } from '@/entities/ticket/ui/TicketDescriptionContent';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import { TicketManagement } from './TicketManagement';

export function TicketTabs({ model }: { model: ReturnType<typeof useTicketDetailModel> & { ticket: NonNullable<ReturnType<typeof useTicketDetailModel>['ticket']> } }) {
  const {
    tabs, setActiveTab, activeTab, ticket, handleDownload,
    sortedHistory,
    expandedHistory, actorNames, setExpandedHistory, canShowManage,
  } = model;

  const [decision, decide] = useState('');
  const uid = model.user?.id || model.user?.user_id || '';
  const customer = model.user?.roles?.some(r=>r==='customer'||r==='customer_admin');
  const closed = ticket.status==='closed';
  const canRate = customer && closed && isCustomerParticipant(ticket,uid);

  return (
    <div className="td-tabs">
      <div className="td-switch" role="group" aria-label="Разделы заявки">
        {tabs.map(({id, icon:Icon, label, count}) =>
          <button key={id} aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>
            <Icon size={17}/>{label}{!!count && <b>{count}</b>}
          </button>)}
      </div>
      {customer && !closed && activeTab==='details' && !ticket.is_archived && <section className="td-next">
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
          resolved:'Решение предложено. Ожидается подтверждение инициатора.',
          canceled:'Заявка отменена.',
          rejected:'Заявка отклонена.',
          new:'Заявка получена. Поддержка проверит данные.',
          pending_approval:'Заявка на согласовании у поддержки. От вас пока ничего не требуется.',
          open:'Заявка согласована. Поддержка готовится начать работу.',
          in_progress:'Поддержка работает над заявкой. Уточнения можно отправить в чат.',
          paused:'Работа на паузе. Поддержка сообщит о возобновлении.',
          reopened:'Заявка возвращена поддержке. Напишите в чате, что осталось исправить.',
        } as Record<string,string>)[ticket.status]}</span>}
      </section>}
      {canRate &&
        <TicketFeedback key={ticket.id + uid} ticketId={ticket.id} authorId={uid}
          closedAt={ticket.closed_at}/>}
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

              <AttachmentGallery files={ticket.attachments} download={handleDownload}/>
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
                    avatarUrl={model.getAvatar(entry.actor_id)}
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
          <TicketManagement model={model}/>
        )}
      </div>
    </div>
  );
}
