import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ChevronRight, FileText, FolderOpen, Plus, Ticket, UserCheck } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { useDashboardModel } from '../model/useDashboardModel';
import { Panel } from './Panel';
import { getPriorityBar, getStatusColor, getStatusLabel, getPriorityColor, getPriorityLabel,
  toShortName } from '../lib/helpers';

export function DashboardOverview({ model }: { model: ReturnType<typeof useDashboardModel> }) {
  const {
    tickets, displayedTickets, navigate, formatDate, formatTime
  } = model;

  return (
    <Panel>
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] px-6 py-5">

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)]">
            <Ticket className="h-5 w-5 text-[var(--accent)]" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Последние заявки
            </h2>

            <p className="mt-0.5 text-sm text-[var(--text-primary)]/40">
              {tickets.length >
              0
                ? 'Недавняя активность по обращениям'
                : 'Здесь появятся ваши обращения'}
            </p>
          </div>
        </div>

        <Link
          to="/tickets"
          className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
        >
          Все заявки

          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {displayedTickets.length ===
      0 ? (
        /* EMPTY */
        <div className="px-6 py-16 text-center lg:py-20">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--hover-1)]">
            <FileText className="h-8 w-8 text-[var(--text-primary)]/20" />
          </div>

          <h3 className="mt-5 text-lg font-semibold text-[var(--text-primary)]">
            Заявок пока нет
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[var(--text-primary)]/40">
            Создайте первую
            заявку, чтобы
            начать работу с
            поддержкой.
          </p>

          <ActionButton
            type="button"
            onClick={() =>
              navigate('/tickets/new', { state: { ticketOrigin: true } })
            }
            className="mt-6 px-5 py-3 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Создать заявку
          </ActionButton>
        </div>
      ) : (
        /* LIST */
        <div className="divide-y divide-[var(--border-color)]">
          {displayedTickets.map(
            (ticket) => (
              <Link
                key={
                  ticket.id
                }
                to={`/tickets/${ticket.number}`}
                className="group relative flex gap-4 px-5 py-5 transition-colors hover:bg-[var(--hover-1)] lg:px-6"
              >
                {/* PRIORITY BAR */}
                <div
                  className={[
                    'absolute inset-y-5 left-0 w-1 rounded-r-full opacity-70 transition-opacity group-hover:opacity-100',
                    getPriorityBar(
                      ticket.priority,
                    ),
                  ].join(
                    ' ',
                  )}
                />

                <div className="min-w-0 flex-1 pl-2">

                  {/* TITLE */}
                  <div className="flex items-start justify-between gap-4">
                    <p className="min-w-0 flex-1 truncate text-base font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--text-primary)]/75">
                      {
                        ticket.title
                      }
                    </p>

                    <div className="hidden shrink-0 text-right sm:block">
                      <p className="text-sm text-[var(--text-primary)]/90">
                        {formatDate(
                          ticket.created_at,
                        )}
                      </p>

                      <p className="mt-0.5 text-xs text-[var(--text-primary)]/75">
                        {formatTime(
                          ticket.created_at,
                        )}
                      </p>
                    </div>
                  </div>

                  {/* BADGES */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm text-[var(--text-primary)]/40">
                      #
                      {
                        ticket.number
                      }
                    </span>

                    <span
                      className={[
                        'rounded-md border px-2 py-1 text-xs font-medium',
                        getStatusColor(
                          ticket.status,
                        ),
                      ].join(
                        ' ',
                      )}
                    >
                      {getStatusLabel(
                        ticket.status,
                      )}
                    </span>

                    <span
                      className={[
                        'rounded-md border px-2 py-1 text-xs font-medium',
                        getPriorityColor(
                          ticket.priority,
                        ),
                      ].join(
                        ' ',
                      )}
                    >
                      {getPriorityLabel(
                        ticket.priority,
                      )}
                    </span>
                  </div>

                  {/* META */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--text-primary)]/90">

                    {ticket
                      .counterparty
                      ?.name && (
                      <span className="flex min-w-0 max-w-[200px] items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 shrink-0" />

                        <span className="truncate">
                          {
                            ticket
                              .counterparty
                              .name
                          }
                        </span>
                      </span>
                    )}

                    {ticket
                      .project
                      ?.key && (
                      <span className="flex items-center gap-1.5 font-mono">
                        <FolderOpen className="h-3.5 w-3.5 shrink-0" />

                        {
                          ticket
                            .project
                            .key
                        }
                      </span>
                    )}

                    {ticket
                      .assignee
                      ?.full_name && (
                      <span className="flex min-w-0 max-w-[180px] items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 shrink-0" />

                        <span className="truncate">
                          {toShortName(
                            ticket
                              .assignee
                              .full_name,
                          )}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-[var(--text-primary)]/20 transition-all group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
              </Link>
            ),
          )}
        </div>
      )}
    </Panel>
  );
}
