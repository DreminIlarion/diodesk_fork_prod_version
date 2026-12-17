import { Link } from 'react-router-dom';
import { User, FolderOpen, UserCheck, Paperclip } from 'lucide-react';
import type { TicketListItem } from '@/entities/types';
import { PRIORITY_MAP, STATUS_MAP } from '../model/config';
import { TicketActions } from './TicketActions';
import { toShortName, formatDate } from '../lib/helpers';

export function TicketKanbanCard({
  ticket: t,
  onTicketUpdated,
  onNavigate,
  showStatus,
}: {
  ticket: TicketListItem;
  showStatus?: boolean;
  onNavigate?: (id: string) => void;
  onTicketUpdated?: () => void;
}) {
  const priorityColor = PRIORITY_MAP[t.priority]?.color || 'priority-medium';
  const priorityLabel = PRIORITY_MAP[t.priority]?.label || t.priority;

  const assigneeName = t.assignee?.full_name || t.assignee?.username || t.assignee?.email || '';

  const reporterName = t.reporter?.full_name || t.reporter?.username || t.reporter?.email || '';

  const hasAttachments = (t as any)?.has_attachments;

  return (
    <Link
      onClick={() => onNavigate?.(t.id)}
      to={`/tickets/${t.number}`}
      className={`
        group bg-[var(--bg-card)] border rounded-xl px-4 py-3.5 cursor-pointer shadow-sm min-h-[140px]
        flex flex-col relative
        transition-[border-color,background-color,box-shadow] duration-200
        hover:bg-[var(--hover-2)] hover:border-[var(--accent)]/40
        border-[var(--border-color)]
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-xs font-mono text-[var(--text-primary)]/45 mb-1.5 leading-none block">
            #{t.number}
          </span>

          <h4 className="text-base font-bold text-[var(--text-primary)] leading-snug tracking-tight line-clamp-2 mb-3">
            {t.title}
          </h4>

          <div className="flex items-center gap-2 mb-3.5 flex-wrap">
            {showStatus && (
              <span
                className={`rounded-lg border px-2 py-1 text-xs font-semibold ${STATUS_MAP[t.status]?.color || 'status-closed'}`}
              >
                {STATUS_MAP[t.status]?.label || t.status}
              </span>
            )}
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${priorityColor}`}
            >
              {priorityLabel}
            </span>
          </div>
        </div>

        <div className="shrink-0">
          <TicketActions ticket={t} onTicketUpdated={onTicketUpdated} />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-color)] pt-3 mt-auto">
        <div className="min-w-0">
          {assigneeName ? (
            <div className="text-xs text-[var(--text-primary)]/75 font-medium truncate max-w-[160px]">
              <UserCheck className="inline-block w-4 h-4 mr-1 text-[var(--text-secondary)] align-[-2px]" />
              {toShortName(assigneeName)}
            </div>
          ) : reporterName ? (
            <div className="text-xs text-[var(--text-primary)]/55 font-medium truncate max-w-[160px]">
              <User className="inline-block w-4 h-4 mr-1 text-[var(--text-secondary)] align-[-2px]" />
              {toShortName(reporterName)}
            </div>
          ) : (
            <span className="text-xs text-[var(--text-secondary)]">—</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-[var(--text-secondary)]">
          {hasAttachments && <Paperclip className="w-4.5 h-4.5" />}
          {t.project?.key && <FolderOpen className="w-4.5 h-4.5" />}
          <span className="text-xs font-semibold ml-0.5 text-[var(--text-primary)]/45">
            {formatDate(t.created_at)}
          </span>
        </div>
      </div>
    </Link>
  );
}
