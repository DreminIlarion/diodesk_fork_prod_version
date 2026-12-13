import { useMemo } from 'react';
import { FileText } from 'lucide-react';
import type { TicketListItem } from '@/entities/types';
import { STATUS_MAP, KANBAN_STATUSES } from '../model/config';
import { compareTicketsByPriority } from '../lib/helpers';
import { TicketKanbanCard } from './TicketKanbanCard';

export function TicketsKanbanColumns({
  tickets,
  onTicketUpdated,
}: {
  tickets: TicketListItem[];
  onTicketUpdated?: () => void;
}) {
  const byStatus = useMemo(() => {
    const m = new Map<string, TicketListItem[]>();
    for (const s of Object.keys(STATUS_MAP)) m.set(s, []);

    for (const t of tickets) {
      const key = m.has(t.status) ? t.status : 'canceled';
      m.get(key)!.push(t);
    }

    // сортировка внутри каждой колонки: приоритет + дата
    for (const [k, arr] of m.entries()) {
      arr.sort(compareTicketsByPriority);
      m.set(k, arr);
    }

    return m;
  }, [tickets]);

  return (
    <>
      {KANBAN_STATUSES.map((st) => {
        const items = byStatus.get(st) ?? [];

        return (
          <div
            key={st}
            className="
              bg-[var(--hover-1)] rounded-xl flex flex-col w-[320px] shrink-0 border h-full
              border-[var(--border-color)]
            "
          >
            {/* header как в KCol */}
            <div className="px-3 py-3 flex items-center justify-between border-b border-[var(--border-color)] shrink-0 bg-[var(--bg-card)] rounded-t-xl">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-2 h-2 rounded-full ${STATUS_MAP[st]?.color || 'status-closed'}`} />
                <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                  {STATUS_MAP[st]?.label || st}
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--hover-2)] text-[var(--text-primary)]/50 shrink-0">
                  {items.length}
                </span>
              </div>
            </div>

            {/* body: как в задачах, но scrollbar скрыт */}
            <div className="p-2.5 flex-1 space-y-2.5 overflow-visible">
              {items.length === 0 ? (
                <div className="h-24 flex flex-col items-center justify-center text-[var(--text-primary)]/30 border border-dashed border-[var(--border-color)] rounded-xl">
                  <FileText className="w-5 h-5 mb-1 opacity-50" />
                  <span className="text-xs">Нет заявок</span>
                </div>
              ) : (
                items.map((t) => (
                  <TicketKanbanCard
                    key={t.id}
                    ticket={t}
                    onTicketUpdated={onTicketUpdated}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
