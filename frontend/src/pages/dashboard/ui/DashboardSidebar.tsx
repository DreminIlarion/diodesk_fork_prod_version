import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Building2, ChevronRight, FolderOpen } from 'lucide-react';
import type { useDashboardModel } from '../model/useDashboardModel';
import { Panel } from './Panel';
import { BarChart } from './BarChart';
import { ACTIVE_STATUSES } from '../model/config';

export function DashboardSidebar({ model }: { model: ReturnType<typeof useDashboardModel> }) {
  const {
    ticketsLast7Days, isSupport, goToTickets, stats, projects, counterparties,
    isCustomer, counterparty
  } = model;

  return (
    <div className="space-y-6 xl:sticky xl:top-5">

      {/* ------------------------------------------------------------
          ACTIVITY
      ------------------------------------------------------------ */}

      <Panel className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Активность
            </h2>

            <p className="mt-1 text-sm text-[var(--text-primary)]/40">
              Заявки за
              последние 7 дней
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--hover-1)]">
            <BarChart3 className="h-5 w-5 text-[var(--text-primary)]/45" />
          </div>
        </div>

        <div className="mt-6">
          <BarChart
            data={
              ticketsLast7Days
            }
          />
        </div>
      </Panel>

      {/* ------------------------------------------------------------
          NEEDS ATTENTION
      ------------------------------------------------------------ */}

      {isSupport && (
        <Panel>
          <div className="border-b border-[var(--border-color)] px-6 py-5">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Требуют внимания
            </h2>

            <p className="mt-1 text-sm text-[var(--text-primary)]/40">
              Быстрый переход к
              заявкам
            </p>
          </div>

          <div className="divide-y divide-[var(--border-color)]">

            {/* CRITICAL */}
            <button
              type="button"
              onClick={() =>
                goToTickets({
                  status:
                    ACTIVE_STATUSES,
                  priority:
                    'critical',
                })
              }
              className="group flex w-full items-center gap-3 px-6 py-4 text-left transition-colors hover:bg-[var(--hover-1)]"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />

              <span className="flex-1 text-sm text-[var(--text-primary)]/60">
                Критические
              </span>

              <span className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
                {
                  stats.critical
                }
              </span>

              <ChevronRight className="h-4 w-4 text-[var(--text-primary)]/20 transition-colors group-hover:text-[var(--accent)]" />
            </button>

            {/* NEW */}
            <button
              type="button"
              onClick={() =>
                goToTickets({
                  status: [
                    'new',
                  ],
                })
              }
              className="group flex w-full items-center gap-3 px-6 py-4 text-left transition-colors hover:bg-[var(--hover-1)]"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-blue-400" />

              <span className="flex-1 text-sm text-[var(--text-primary)]/60">
                Новые
              </span>

              <span className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
                {stats.new}
              </span>

              <ChevronRight className="h-4 w-4 text-[var(--text-primary)]/20 transition-colors group-hover:text-[var(--accent)]" />
            </button>

            {/* WAITING */}
            <button
              type="button"
              onClick={() =>
                goToTickets({
                  status: [
                    'waiting',
                  ],
                })
              }
              className="group flex w-full items-center gap-3 px-6 py-4 text-left transition-colors hover:bg-[var(--hover-1)]"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-yellow-400" />

              <span className="flex-1 text-sm text-[var(--text-primary)]/60">
                Ожидают ответа
              </span>

              <span className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
                {
                  stats.waiting
                }
              </span>

              <ChevronRight className="h-4 w-4 text-[var(--text-primary)]/20 transition-colors group-hover:text-[var(--accent)]" />
            </button>
          </div>
        </Panel>
      )}

      {/* ------------------------------------------------------------
          PROJECTS
      ------------------------------------------------------------ */}

      <Panel>
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Проекты
            </h2>

            <p className="mt-1 text-sm text-[var(--text-primary)]/40">
              Недавние проекты
            </p>
          </div>

          <Link
            to="/projects"
            className="group inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)]"
          >
            Все

            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {projects.length ===
        0 ? (
          <div className="px-6 py-10 text-center">
            <FolderOpen className="mx-auto h-10 w-10 text-[var(--text-primary)]/15" />

            <p className="mt-3 text-sm text-[var(--text-primary)]/40">
              Проектов пока нет
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {projects
              .slice(0, 4)
              .map(
                (project) => (
                  <Link
                    key={
                      project.id
                    }
                    to={`/projects/${project.id}`}
                    className="group flex items-center gap-3 px-6 py-4 transition-colors hover:bg-[var(--hover-1)]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-open-bg)]">
                      <FolderOpen className="h-5 w-5 text-[var(--status-open-text)]" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {
                          project.name
                        }
                      </p>

                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-mono text-xs text-[var(--text-primary)]/40">
                          {
                            project.key
                          }
                        </span>

                        <span
                          className={[
                            'rounded border px-1.5 py-0.5 text-[11px] font-medium',
                            project.status ===
                            'active'
                              ? 'status-resolved'
                              : 'status-closed',
                          ].join(
                            ' ',
                          )}
                        >
                          {project.status ===
                          'active'
                            ? 'Активен'
                            : 'Архив'}
                        </span>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-primary)]/20 transition-colors group-hover:text-[var(--accent)]" />
                  </Link>
                ),
              )}
          </div>
        )}
      </Panel>

      {/* ------------------------------------------------------------
          COUNTERPARTIES — SUPPORT
      ------------------------------------------------------------ */}

      {isSupport &&
        counterparties.length >
          0 && (
          <Panel>
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Контрагенты
                </h2>

                <p className="mt-1 text-sm text-[var(--text-primary)]/40">
                  Последние
                  контрагенты
                </p>
              </div>

              <Link
                to="/counterparties"
                className="group inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)]"
              >
                Все

                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="divide-y divide-[var(--border-color)]">
              {counterparties
                .slice(0, 3)
                .map(
                  (item) => (
                    <Link
                      key={
                        item.id
                      }
                      to={`/counterparties/${item.id}`}
                      className="group flex items-center gap-3 px-6 py-4 transition-colors hover:bg-[var(--hover-1)]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-waiting-bg)]">
                        <Building2 className="h-5 w-5 text-[var(--status-waiting-text)]" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {
                            item.name
                          }
                        </p>

                        {item.inn && (
                          <p className="mt-1 font-mono text-xs text-[var(--text-primary)]/35">
                            ИНН{' '}
                            {
                              item.inn
                            }
                          </p>
                        )}
                      </div>

                      <span
                        className={[
                          'shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium',
                          item.is_active
                            ? 'status-resolved'
                            : 'status-closed',
                        ].join(
                          ' ',
                        )}
                      >
                        {item.is_active
                          ? 'Активен'
                          : 'Неактивен'}
                      </span>
                    </Link>
                  ),
                )}
            </div>
          </Panel>
        )}

      {/* ------------------------------------------------------------
          COMPANY — CUSTOMER
      ------------------------------------------------------------ */}

      {isCustomer &&
        counterparty && (
          <Panel className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]">
                <Building2 className="h-6 w-6 text-white" />
              </div>

              <div className="min-w-0">
                <p className="text-sm text-[var(--text-primary)]/40">
                  Ваша компания
                </p>

                <h2 className="mt-1 truncate text-lg font-bold text-[var(--text-primary)]">
                  {
                    counterparty.name
                  }
                </h2>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-[var(--border-color)] pt-5">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[var(--text-primary)]/40">
                  Тип
                </span>

                <span className="text-right text-sm font-medium text-[var(--text-primary)]/70">
                  {counterparty.counterparty_type ||
                    'Контрагент'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[var(--text-primary)]/40">
                  ИНН
                </span>

                <span className="rounded-md bg-[var(--hover-1)] px-2 py-1 font-mono text-sm text-[var(--text-primary)]/70">
                  {counterparty.inn ||
                    '—'}
                </span>
              </div>
            </div>

            <Link
              to="/my-company"
              className="mt-6 flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--hover-1)] px-4 text-sm font-medium text-[var(--text-primary)]/65 transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)]"
            >
              Подробнее

              <ArrowRight className="h-4 w-4" />
            </Link>
          </Panel>
        )}
    </div>
  );
}
