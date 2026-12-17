import { Link } from 'react-router-dom';
import { ChevronRight, Building2, User, FolderOpen, UserCheck, Paperclip } from 'lucide-react';
import type { TicketListItem } from '@/entities/types';
import { STATUS_MAP, PRIORITY_MAP } from '../model/config';
import { toShortName, formatDate } from '../lib/helpers';
import { TicketActions } from './TicketActions';

/* ═══ TICKET ROW ═══ */
export function TicketRow({ ticket, showAssignee, showReporter, onTicketUpdated, onNavigate, highlighted }: {
  ticket: TicketListItem;
  showAssignee: boolean;
  showReporter: boolean;
  onTicketUpdated?: () => void;
  onNavigate?: (ticketId: string) => void;
  highlighted?: boolean;
}) {
  const statusLabel = STATUS_MAP[ticket.status]?.label || ticket.status;
  const statusColor = STATUS_MAP[ticket.status]?.color || 'status-closed';
  const priorityLabel = PRIORITY_MAP[ticket.priority]?.label || ticket.priority;
  const priorityColor = PRIORITY_MAP[ticket.priority]?.color || 'priority-medium';

  return (
    <Link
      to={`/tickets/${ticket.number}`}
      onClick={() => onNavigate?.(ticket.id)}
      className={`grid items-start px-4 py-3.5 rounded-xl
                 hover:bg-[var(--hover-1)] active:bg-[var(--hover-2)]
                 transition-colors duration-100 group
                 ${highlighted ? 'ring-2 ring-[var(--accent)]/40 bg-[var(--accent)]/5' : ''}`}
      style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr) minmax(0,1fr) 160px 120px 110px 50px' }}
    >
      <div className="min-w-0 pr-3">
        <span className="text-[17px] font-semibold text-[var(--text-primary)] block leading-snug
                 group-hover:text-[var(--text-primary)]/70 transition-colors line-clamp-1">
          {ticket.title}
        </span>
        <span className="text-[15px] font-mono text-[var(--text-primary)]/65 mt-0.5 block">
          {ticket.number}
        </span>
        {ticket.has_attachments && (
          <span className="inline-flex items-center gap-1 text-[13px] text-[var(--text-primary)]/40 mt-1">
            <Paperclip size={18} /> Вложение
          </span>
        )}
      </div>

      <div className="min-w-0 pr-2 self-center">
        {ticket.counterparty?.name ? (
          <span className="flex items-center gap-1 text-[16px] text-[var(--text-primary)]/90 truncate">
            <Building2 size={18} className="shrink-0 text-[var(--text-primary)]/40" />
            <span className="truncate">{ticket.counterparty.name}</span>
          </span>
        ) : (
          <span className="text-[16px] text-[var(--text-primary)]/20">—</span>
        )}
        {ticket.project?.key && (
          <span className="flex items-center gap-1 text-[16px] text-[var(--text-primary)]/35 mt-0.5 truncate">
            <FolderOpen size={18} className="shrink-0" />
            <span className="font-mono truncate">{ticket.project.key}</span>
          </span>
        )}
      </div>

      <div className="min-w-0 pr-2 self-center">
        {showAssignee && (
          (ticket.assignee?.full_name || ticket.assignee?.username) ? (
            <span className="flex items-center gap-1 text-[16px] text-[var(--text-primary)]/80 truncate">
              <UserCheck size={18} className="shrink-0 text-[var(--text-primary)]/40" />
              <span className="truncate">
                {toShortName(ticket.assignee.full_name || ticket.assignee.username)}
              </span>
            </span>
          ) : (
            <span className="text-[16px] text-[var(--text-primary)]/20">—</span>
          )
        )}
        {showReporter && (
          (ticket.reporter?.full_name || ticket.reporter?.username) ? (
            <span className="flex items-center gap-1 text-[16px] text-[var(--text-primary)]/55 mt-0.5 truncate">
              <User size={18} className="shrink-0" />
              <span className="truncate">
                {toShortName(ticket.reporter.full_name || ticket.reporter.username)}
              </span>
            </span>
          ) : null
        )}
        {!showAssignee && !showReporter && (
          <span className="text-[16px] text-[var(--text-primary)]/20">—</span>
        )}
      </div>

      <div className="self-center">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[14px] font-semibold
                         border whitespace-nowrap ${statusColor}`}>
          {statusLabel}
        </span>
      </div>

      <div className="self-center">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[14px] font-semibold
                         border whitespace-nowrap ${priorityColor}`}>
          {priorityLabel}
        </span>
      </div>

      <div className="self-center text-right">
        <span className="text-[15px] text-[var(--text-primary)]/45 whitespace-nowrap">
          {formatDate(ticket.created_at)}
        </span>
      </div>

      <div className="self-center flex items-center justify-end gap-1">
        <TicketActions ticket={ticket} onTicketUpdated={onTicketUpdated} />
        <ChevronRight size={18}
          className="text-[var(--text-primary)]/20 group-hover:text-[var(--accent-light)]
                     group-hover:translate-x-0.5 transition-all shrink-0" />
      </div>
    </Link>
  );
}
