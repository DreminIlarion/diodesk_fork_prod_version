import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import { Link } from 'react-router-dom';
import { Building2, UserRound, Paperclip, FolderOpen } from 'lucide-react';
import type { TicketListItem } from '@/entities/types';
import { toShortName, formatDate } from '../lib/helpers';
import { TicketActions } from './TicketActions';

export interface RowProps {
  ticket: TicketListItem;
  showAssignee: boolean;
  showReporter: boolean;
  onTicketUpdated?: () => void;
  onNavigate?: (ticketId:string) => void;
  highlighted?: boolean;
}

export function TicketRow({ ticket:t, showAssignee, showReporter, onTicketUpdated, onNavigate, highlighted, board }:RowProps & {board?:boolean}) {
  const support = t.title.startsWith('[Поддержка DIO Desk] ');
  const title = support ? t.title.slice('[Поддержка DIO Desk] '.length) || t.title : t.title;
  const assignee = t.assignee?.full_name || t.assignee?.username || t.assignee?.email;
  const author = t.reporter?.full_name || t.reporter?.username || t.reporter?.email;
  const project = t.project?.name || t.project?.key;
  return <article className={board?'tl-item tl-card':'tl-item'} data-highlight={highlighted} data-priority={t.priority}>
    <Link to={'/tickets/'+t.number} onClick={()=>onNavigate?.(t.id)} className="tl-grid" data-people={showAssignee || showReporter}>
      <div className="tl-topic">
        <strong title={t.title}>{title}</strong>
        <div className="tl-meta"><span>#{t.number}</span>{t.has_attachments && <Paperclip aria-label="Есть вложения" size={14}/>}
          {support && <span>Поддержка DIO Desk</span>}<TicketBadge kind="type" value={t.type} compact/></div>
      </div>
      <div className="tl-account">
        <div className="tl-company"><Building2 size={15}/><span title={t.counterparty?.name}>{t.counterparty?.name || (project ? 'Проект' : 'Внутренняя заявка')}</span></div>
        {project && <small title={project}><FolderOpen size={14}/><span>{project}</span></small>}
      </div>
      {(showAssignee || showReporter) && <div className="tl-people">
        <i aria-hidden="true">{(showAssignee?assignee:author)?.trim().slice(0,1).toUpperCase() || <UserRound size={16}/>}</i>
        {showAssignee && <span className="tl-owner" title={assignee || 'Не назначен'}><em>Исполнитель</em> {assignee ? toShortName(assignee) : 'Не назначен'}</span>}
        {showReporter && author && <span title={author}><em>Автор</em> {toShortName(author)}</span>}
      </div>}
      <div className="tl-state">
        {!board && <TicketBadge kind="status" value={t.status} compact/>}
        <TicketBadge kind="priority" value={t.priority} compact/>
      </div>
      <time dateTime={t.created_at} title={new Date(t.created_at).toLocaleString('ru-RU')}>{formatDate(t.created_at)}</time>
    </Link>
    <div className="tl-menu"><TicketActions ticket={t} onTicketUpdated={onTicketUpdated}/></div>
  </article>;
}
