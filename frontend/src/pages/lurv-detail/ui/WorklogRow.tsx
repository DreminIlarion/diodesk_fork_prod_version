import { AlertCircle, Trash2, Ticket as TicketIcon, ListTodo } from 'lucide-react';
import { type Worklog } from '../model/types';
import { getWLStatusMeta, getTask } from '../lib/helpers';

export function WorklogRow({
  worklog, onDelete, compact = false,
}: { worklog: Worklog; compact?: boolean; onDelete?: (wl: Worklog) => void }) {
  const meta = getWLStatusMeta(worklog.status);
  const task = getTask(worklog.task_id);
  const canDelete = worklog.status === 'draft' && !worklog.timesheet_id;

  return (
    <div className={`group bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                    hover:border-[var(--border-color)]/80 transition-all ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex items-start gap-3">
        {/* Часы — большая плашка */}
        <div className="flex flex-col items-center justify-center px-3 py-1.5 rounded-lg bg-[var(--accent-soft)]
                        border border-[var(--accent)]/15 flex-shrink-0 min-w-[64px]">
          <span className="text-lg font-bold text-[var(--text-primary)] leading-none">
            {parseFloat(worklog.hours_spent).toFixed(1)}
          </span>
          <span className="text-[9px] uppercase text-[var(--text-primary)]/60 font-semibold tracking-wider mt-0.5">часов</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            {task && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20
                              text-[13px] text-purple-400 font-medium max-w-[280px]">
                <ListTodo className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{task.title}</span>
              </span>
            )}
            {task?.ticket_number && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20
                              text-[13px] text-blue-400 font-medium">
                <TicketIcon className="w-3 h-3" />#{task.ticket_number}
              </span>
            )}
            <span className={`px-2 py-0.5 rounded-md text-[13px] font-medium border ${meta.bg} ${meta.color} ${meta.border}`}>
              {meta.label}
            </span>
          </div>

          <p className="text-sm text-[var(--text-primary)]/80 leading-relaxed">{worklog.description}</p>

          {worklog.rejection_reason && (
            <div className="mt-2 flex items-start gap-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-l text-red-300 leading-relaxed">
                <span className="font-semibold">Причина отклонения:</span> {worklog.rejection_reason}
              </p>
            </div>
          )}
        </div>

        {!compact && canDelete && onDelete && (
          <button onClick={() => onDelete(worklog)}
            className="p-1.5 rounded-lg hover:bg-red-500/20 text-[var(--text-primary)]/40 hover:text-red-400
                       opacity-0 group-hover:opacity-100 transition-all flex-shrink-0">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
