import { AlertTriangle, CheckCircle2, ChevronRight, Clock3, Loader2, RefreshCw, Target,
  Timer, TrendingDown, TrendingUp, PlayCircle } from 'lucide-react';
import { useTaskAnalyticsModel } from './model/useTaskAnalyticsModel';
import { StatCard } from './ui/StatCard';
import { formatSignedHours, formatPercent, formatDuration, formatHours } from './lib/helpers';
import { STATUS_ORDER, STATUS_COLOR, STATUS_LABEL } from './model/config';

export function TaskAnalytics(props: Parameters<typeof useTaskAnalyticsModel>[0]) {
  const {
    loading, error, load, analytics, refreshing, tasks, onTaskOpen
  } = useTaskAnalyticsModel(props);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[var(--text-primary)]/40">
          <Loader2 className="w-7 h-7 animate-spin text-[var(--accent)]" />

          <span className="text-sm">
            Считаем аналитику...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center">
          <AlertTriangle className="w-8 h-8 mx-auto text-red-400" />

          <div className="mt-3 font-semibold text-[var(--text-primary)]">
            Не удалось загрузить
            аналитику
          </div>

          <div className="mt-1 text-sm text-[var(--text-primary)]/50">
            {String(error)}
          </div>

          <button
            type="button"
            onClick={() =>
              load()
            }
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--hover-2)] border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)]/70 hover:bg-[var(--hover-3)]"
          >
            <RefreshCw className="w-4 h-4" />
            Повторить
          </button>
        </div>
      </div>
    );
  }

  const variancePositive =
    analytics.variance > 0;

  const varianceNegative =
    analytics.variance < 0;

  return (
    <div className="h-full overflow-y-auto pr-1 pb-8 scrollbar-thin scrollbar-thumb-[var(--hover-3)] scrollbar-track-transparent">
      <div className=" mx-auto space-y-5">
        {/* HEADER */}

        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Аналитика задач
            </h2>

            <p className="mt-0.5 text-sm text-[var(--text-primary)]/40">
              Показатели для
              выбранного контекста и
              фильтров
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              load(true)
            }
            disabled={
              refreshing
            }
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm text-[var(--text-primary)]/55 hover:text-[var(--text-primary)] hover:bg-[var(--hover-1)] disabled:opacity-40 transition-colors"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing
                ? 'animate-spin'
                : ''
                }`}
            />

            Обновить
          </button>
        </div>

        {/* FIRST METRICS */}

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <StatCard
            title="Всего задач"
            value={tasks.length}
            sub="В выбранном контексте"
            icon={
              <Target className="w-4 h-4" />
            }
          />

          <StatCard
            title="Выполнено"
            value={analytics.done}
            sub={`${analytics.completionPercent.toLocaleString(
              'ru-RU',
              {
                maximumFractionDigits: 1,
              },
            )}% от всех задач`}
            icon={
              <CheckCircle2 className="w-4 h-4" />
            }
            tone="success"
          />

          <StatCard
            title="Просрочено сейчас"
            value={
              analytics.overdue
            }
            sub={
              analytics.overdue >
                0
                ? 'Активные задачи за пределами срока'
                : 'Текущих просрочек нет'
            }
            icon={
              <AlertTriangle className="w-4 h-4" />
            }
            tone={
              analytics.overdue >
                0
                ? 'danger'
                : 'default'
            }
          />

          <StatCard
            title="Отклонение трудозатрат"
            value={formatSignedHours(
              analytics.variance,
            )}
            sub={
              analytics.planned >
                0
                ? formatPercent(
                  analytics.variancePercent,
                )
                : 'Нет плановых часов'
            }
            icon={
              variancePositive ? (
                <TrendingUp className="w-4 h-4" />
              ) : varianceNegative ? (
                <TrendingDown className="w-4 h-4" />
              ) : (
                <Clock3 className="w-4 h-4" />
              )
            }
            tone={
              variancePositive
                ? 'danger'
                : varianceNegative
                  ? 'success'
                  : 'default'
            }
          />
        </div>

        {/* TIME METRICS */}

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          <StatCard
            title="Завершено с опозданием"
            value={
              analytics.completedLate
            }
            sub="Завершены позже установленного срока"
            icon={
              <Clock3 className="w-4 h-4" />
            }
            tone={
              analytics.completedLate >
                0
                ? 'warning'
                : 'default'
            }
          />

          <StatCard
            title="Среднее время выполнения"
            value={
              analytics.averageCycleHours !=
                null
                ? formatDuration(
                  analytics.averageCycleHours,
                )
                : '—'
            }
            sub="От начала работы до завершения"
            icon={
              <Timer className="w-4 h-4" />
            }
          />

          <StatCard
            title="Работают сейчас"
            value={
              analytics.currentlyWorking
            }
            sub="Есть активная рабочая сессия"
            icon={
              <PlayCircle className="w-4 h-4" />
            }
            tone={
              analytics.currentlyWorking >
                0
                ? 'success'
                : 'default'
            }
          />
        </div>

        {/* PLAN / FACT */}

        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-color)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Трудозатраты
            </h3>

            <p className="mt-0.5 text-xs text-[var(--text-primary)]/35">
              Сравнение плановых и
              фактических часов
            </p>
          </div>

          <div className="grid md:grid-cols-3">
            <div className="p-5 md:border-r border-[var(--border-color)]">
              <div className="text-sm text-[var(--text-primary)]/45">
                План
              </div>

              <div className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
                {formatHours(
                  analytics.planned,
                )}
              </div>
            </div>

            <div className="p-5 border-t md:border-t-0 md:border-r border-[var(--border-color)]">
              <div className="text-sm text-[var(--text-primary)]/45">
                Факт
              </div>

              <div className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
                {formatHours(
                  analytics.actual,
                )}
              </div>
            </div>

            <div className="p-5 border-t md:border-t-0 border-[var(--border-color)]">
              <div className="text-sm text-[var(--text-primary)]/45">
                Разница
              </div>

              <div
                className={`mt-2 text-3xl font-bold ${variancePositive
                  ? 'text-red-400'
                  : varianceNegative
                    ? 'text-emerald-500'
                    : 'text-[var(--text-primary)]'
                  }`}
              >
                {formatSignedHours(
                  analytics.variance,
                )}
              </div>

              {analytics.planned >
                0 && (
                  <div
                    className={`mt-1 text-sm font-medium ${variancePositive
                      ? 'text-red-400/70'
                      : varianceNegative
                        ? 'text-emerald-500/70'
                        : 'text-[var(--text-primary)]/40'
                      }`}
                  >
                    {formatPercent(
                      analytics.variancePercent,
                    )}{' '}
                    от плана
                  </div>
                )}
            </div>
          </div>

          {analytics.planned >
            0 && (
              <div className="px-5 pb-5">
                <div className="h-2 rounded-full bg-[var(--hover-2)] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${analytics.actual >
                      analytics.planned
                      ? 'bg-red-400'
                      : 'bg-emerald-500'
                      }`}
                    style={{
                      width: `${Math.min(
                        (analytics.actual /
                          analytics.planned) *
                        100,
                        100,
                      )}%`,
                    }}
                  />
                </div>

                <div className="mt-2 flex justify-between gap-3 text-[11px] text-[var(--text-primary)]/35">
                  <span>
                    Факт:{' '}
                    {formatHours(
                      analytics.actual,
                    )}
                  </span>

                  <span>
                    План:{' '}
                    {formatHours(
                      analytics.planned,
                    )}
                  </span>
                </div>
              </div>
            )}
        </section>

        <div className="grid xl:grid-cols-[0.8fr_1.2fr] gap-5">
          {/* STATUSES */}

          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-color)]">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                По статусам
              </h3>
            </div>

            <div className="p-5 space-y-4">
              {STATUS_ORDER.map(
                (status) => {
                  const count =
                    analytics
                      .statusCounts[
                    status
                    ];

                  if (!count) {
                    return null;
                  }

                  const percentage =
                    tasks.length > 0
                      ? (count /
                        tasks.length) *
                      100
                      : 0;

                  return (
                    <div
                      key={
                        status
                      }
                    >
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${STATUS_COLOR[status]}`}
                          />

                          <span className="text-sm text-[var(--text-primary)]/70 truncate">
                            {
                              STATUS_LABEL[
                              status
                              ]
                            }
                          </span>
                        </div>

                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {count}
                        </span>
                      </div>

                      <div className="h-1.5 bg-[var(--hover-2)] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${STATUS_COLOR[status]}`}
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                },
              )}

              {tasks.length ===
                0 && (
                  <div className="py-10 text-center text-sm text-[var(--text-primary)]/35">
                    Нет задач
                  </div>
                )}
            </div>
          </section>

          {/* TASK VARIANCES */}

          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-color)]">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                План / факт по задачам
              </h3>

              <p className="mt-0.5 text-xs text-[var(--text-primary)]/35">
                Сравнение фактических и плановых трудозатрат
              </p>
            </div>

            {analytics
              .tasksWithVariance
              .length > 0 ? (
              <div className="divide-y divide-[var(--border-color)]">
                {analytics
                  .tasksWithVariance
                  .slice(0, 10)
                  .map(
                    (item) => {
                      const over =
                        item.variance >
                        0;

                      return (
                        <button
                          type="button"
                          key={
                            item
                              .task
                              .id
                          }
                          onClick={() =>
                            onTaskOpen?.(
                              item.task,
                            )
                          }
                          className={`w-full flex items-center gap-4 px-5 py-3.5 text-left transition-colors ${onTaskOpen
                            ? 'hover:bg-[var(--hover-1)] cursor-pointer'
                            : 'cursor-default'
                            }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] text-[var(--text-primary)]/35 shrink-0">
                                #
                                {
                                  item
                                    .task
                                    .number
                                }
                              </span>

                              <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                                {
                                  item
                                    .task
                                    .title
                                }
                              </span>
                            </div>

                            <div className="mt-1.5 flex items-center gap-3 text-xs text-[var(--text-primary)]/40">
                              <span>
                                План{' '}
                                {formatHours(
                                  item.planned,
                                )}
                              </span>

                              <span>
                                Факт{' '}
                                {formatHours(
                                  item.actual,
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div
                              className={`text-sm font-semibold ${item.variance > 0
                                  ? 'text-red-400'
                                  : item.variance < 0
                                    ? 'text-emerald-500'
                                    : 'text-[var(--text-primary)]/60'
                                }`}
                            >
                              {formatSignedHours(item.variance)}
                            </div>

                            <div
                              className={`mt-0.5 text-[11px] ${item.percent > 0
                                  ? 'text-red-400/60'
                                  : item.percent < 0
                                    ? 'text-emerald-500/60'
                                    : 'text-[var(--text-primary)]/35'
                                }`}
                            >
                              {formatPercent(item.percent)}
                            </div>
                          </div>

                          {onTaskOpen && (
                            <ChevronRight className="w-4 h-4 text-[var(--text-primary)]/20 shrink-0" />
                          )}
                        </button>
                      );
                    },
                  )}
              </div>
            ) : (
              <div className="py-14 text-center">
                <Clock3 className="w-7 h-7 mx-auto text-[var(--text-primary)]/20" />

                <div className="mt-2 text-sm text-[var(--text-primary)]/35">
                  Нет задач с превышением плановых трудозатрат
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default TaskAnalytics;
