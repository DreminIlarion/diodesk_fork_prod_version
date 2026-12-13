import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronRight, MoreHorizontal, Plus, Trash2, Pencil, AlertTriangle,
  CheckCircle2, PlayCircle, PauseCircle, SkipForward, Flag, Target, ListChecks,
  FileText, User, Users, UserPlus, Info, Loader2, CalendarDays } from 'lucide-react';
import { tasksApi, ticketsApi } from '@/entities/api/client';
import type { ProjectStageResponse } from '@/entities/types';
import { type UsersMap } from '../model/types';
import { effectiveStatus, parseDate, actualEnd, countWorkdays, daysBetween, isOverPlan,
  overrunDays, formatDate, formatDateTime } from '../lib/helpers';
import { STATUS, ST_LABEL } from '../model/config';
import { StageNumber } from './StageNumber';
import { StatusBadge } from './StatusBadge';
import { SectionCard } from './SectionCard';
import { EmptyState } from './EmptyState';
import { StageActionButton } from './StageActionButton';
import { Avatar } from './Avatar';
import { AssigneesModal } from './AssigneesModal';

export function StageDetail({
  stage,
  users,
  currentUserId,
  totalStages,
  busy,
  projectId,
  onBack,
  onEdit,
  onDelete,
  onAction,
  onSetAssignees,
}: {
  stage: ProjectStageResponse;
  users: UsersMap;
  currentUserId?: string;
  totalStages: number;
  busy: boolean;
  projectId: string;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAction: (action: 'start' | 'pause' | 'resume' | 'complete' | 'skip') => Promise<void>;
  onSetAssignees: (ids: string[]) => Promise<void>;
}) {
  const [assigneesOpen, setAssigneesOpen] = useState(false);
  const [savingAssignees, setSavingAssignees] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [stageTasks, setStageTasks] = useState<any[]>([]);
  const [loadingStageTasks, setLoadingStageTasks] = useState(false);

  const responsible = stage.responsible_id ? users[stage.responsible_id] : null;
  const assigneeIds = stage.assignee_ids ?? [];

  const effective = effectiveStatus(stage);
  const config = STATUS[effective];

  const canStart = stage.status === 'planned';
  const canPause = stage.status === 'active';
  const canResume = stage.status === 'on_hold';
  const canComplete = stage.status === 'active';
  const canSkip = stage.status === 'planned' || stage.status === 'on_hold';

  const plannedStart = parseDate(stage.planned_start);
  const plannedEnd = parseDate(stage.planned_end);
  const started = parseDate(stage.started_at);
  const finished = actualEnd(stage);

 const plannedDays = plannedStart && plannedEnd ? countWorkdays(plannedStart, plannedEnd) : null;
const plannedHours = plannedDays != null ? plannedDays * 8 : null;
const actualDays = started && finished ? Math.max(1, daysBetween(started, finished) + 1) : null;
  const late = isOverPlan(stage);
  const lateDays = overrunDays(stage);

  useEffect(() => {
    let cancelled = false;
    setLoadingStageTasks(true);

    collectPages(async (page, size) => {
      const { columns } = await tasksApi.getKanban(
        { type: 'project', project_id: projectId },
        { page, size, stage_ids: [stage.id] },
      );
      return {
        items: columns.flatMap(column => column.tasks.items),
        has_next: columns.some(column => column.tasks.has_next),
      };
    })
      .then(({ items }) => {
        if (!cancelled) setStageTasks(items);
      })
      .catch(() => {
        if (!cancelled) setStageTasks([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStageTasks(false);
      });

    return () => {
      cancelled = true;
    };
  }, [stage.id, projectId]);

  const saveAssignees = async (ids: string[]) => {
    setSavingAssignees(true);
    try {
      await onSetAssignees(ids);
    } finally {
      setSavingAssignees(false);
    }
  };


    const [stageTickets, setStageTickets] = useState<any[]>([]);
  const [loadingStageTickets, setLoadingStageTickets] = useState(false);

  useEffect(() => {
    if (!stage.id) return;

    let cancelled = false;
    setLoadingStageTickets(true);

    collectPages((page, size) => ticketsApi.search(page, size, { field: 'stageId', op: '$eq', value: stage.id }))
      .then((r: any) => { if (!cancelled) setStageTickets(r.items ?? []); })
      .catch(() => { if (!cancelled) setStageTickets([]); })
      .finally(() => { if (!cancelled) setLoadingStageTickets(false); });

    return () => { cancelled = true; };
  }, [stage.id]);

  const headerStatusBadges = (
    <div className="flex flex-wrap items-center gap-2">
      <StageNumber order={stage.execution_order} />
      <StatusBadge status={stage.status} />
      {effective === 'overdue' && <StatusBadge status="overdue" />}
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* 1. Навигация назад */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Все этапы</span>
      </button>

      {/* 2. Шапка этапа */}
      <div className="glass-card p-5 sm:p-6 lg:p-7 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          {/* Левая часть: название, порядковый номер, статус */}
          <div className="min-w-0 flex-1 space-y-3">
            {headerStatusBadges}

            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] break-words">
              {stage.name}
            </h1>

            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Этап {stage.execution_order} из {totalStages}
            </p>
          </div>

          {/* Правая часть: действия с этапом (редактирование, меню) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEdit}
              disabled={busy}
              className="btn-secondary gap-2 text-sm px-3 py-2.5"
            >
              <Pencil className="w-4 h-4" />
              <span>Редактировать</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen(v => !v)}
                disabled={busy}
                title="Дополнительные действия"
                className="btn-secondary w-11 h-11 p-0 justify-center"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {menuOpen && (
                <>
                  {/* клик вне меню */}
                  <button
                    type="button"
                    className="fixed inset-0 z-20 cursor-default"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div
                    className="absolute right-0 top-full mt-2 z-30 w-56 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] py-1.5"
                    style={{ boxShadow: 'var(--shadow-lg)' }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete();
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-[var(--accent)] hover:bg-[var(--accent-soft)] text-left transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Удалить этап</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Основная сетка: слева контент, справа сайдбар */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)] gap-6 items-start">
        {/* LEFT / MAIN */}
        <div className="space-y-6">
          {/* 3.1 Описание этапа */}
          <SectionCard title="Описание этапа" icon={FileText}>
            <div className="p-5 sm:p-6">
              {stage.description ? (
                <p className="text-base leading-7 text-[var(--text-secondary)] whitespace-pre-wrap">
                  {stage.description}
                </p>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">
                  Описание не заполнено
                </p>
              )}
            </div>
          </SectionCard>

          {/* 3.2 Сроки выполнения */}
          <SectionCard
            title="Сроки выполнения"
            description="Плановые и фактические показатели по этапу"
            icon={CalendarDays}
          >
            <div className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* План */}
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      План
                    </h3>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">Начало</p>
                      <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                        {formatDate(stage.planned_start)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">Окончание</p>
                      <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                        {formatDate(stage.planned_end)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">Длительность</p>
                      <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                        {plannedDays != null ? `${plannedDays} дн. / ${plannedHours} ч` : '—'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Факт */}
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${late ? 'bg-[var(--accent)]' : 'bg-emerald-500'
                        }`}
                    />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Факт
                    </h3>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">Начало</p>
                      <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                        {formatDate(stage.started_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">Окончание</p>
                      <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                        {stage.completed_at
                          ? formatDate(stage.completed_at)
                          : stage.started_at
                            ? 'Выполняется'
                            : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">Длительность</p>
                      <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                        {actualDays != null ? `${actualDays} дн.` : '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Предупреждение о просрочке */}
              {late && (
                <div className="flex items-start gap-3 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-4">
                  <AlertTriangle className="w-5 h-5 text-[var(--accent)] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[var(--accent)]">
                      Превышение планового срока
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Фактическое выполнение превышает план на {lateDays} дн.
                    </p>
                  </div>
                </div>
              )}

              {/* Визуальное сравнение длительности */}
              {plannedDays != null && actualDays != null && plannedDays > 0 && (
                <div className="space-y-4 pt-4 border-t border-[var(--border-color)]">
                  <div>
                    <div className="flex justify-between mb-1 text-xs text-[var(--text-muted)]">
                      <span>Плановая длительность</span>
                      {plannedDays != null ? `${plannedDays} дн. / ${plannedHours} ч` : '—'}
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--hover-3)] overflow-hidden">
                      <div className="h-full w-full rounded-full bg-blue-500/70" />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1 text-xs text-[var(--text-muted)]">
                      <span>Фактическая длительность</span>
                      <span>{actualDays} дн.</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--hover-3)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${late ? 'bg-[var(--accent)]' : 'bg-emerald-500'
                          }`}
                        style={{
                          width: `${Math.min(100, (actualDays / plannedDays) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>

          {/* 3.3 Критерии приёмки */}
          <SectionCard
            title="Критерии приёмки"
            description="Условия, при которых этап считается завершённым"
            icon={ListChecks}
          >
            {!stage.completion_criteria.length ? (
              <div className="p-5 sm:p-6 text-sm text-[var(--text-muted)]">
                Критерии не указаны
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {stage.completion_criteria.map((criterion, index) => (
                  <div key={index} className="flex items-start gap-3 px-5 sm:px-6 py-4">
                    <div className="w-8 h-8 rounded-lg bg-[var(--hover-2)] flex items-center justify-center shrink-0">
                      <Target className="w-4 h-4 text-[var(--accent)]" />
                    </div>
                    <p className="flex-1 pt-0.5 text-sm leading-6 text-[var(--text-secondary)]">
                      {criterion}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* 3.3 Заявки на этапе */}
          <SectionCard
            title="Заявки на этапе"
            description={
              loadingStageTickets
                ? 'Загружаем список заявок...'
                : `${stageTickets.length} заявок`
            }
            icon={FileText}
            action={
              <Link
                state={{ ticketOrigin: true }} to={`/tickets/new?project_id=${projectId}&stage_id=${stage.id}`}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent)]/90 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Создать заявку
              </Link>
            }
          >
            {loadingStageTickets ? (
              <div className="p-5 sm:p-6 flex items-center gap-3 text-sm text-[var(--text-muted)]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Загружаем заявки...</span>
              </div>
            ) : !stageTickets.length ? (
              <EmptyState
                icon={FileText}
                title="Заявок нет"
                description="К этому этапу пока не привязано ни одной заявки."
              />
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {stageTickets.map((t: any) => (
                  <Link
                    key={t.id}
                    to={`/tickets/${t.number}`}
                    className="group w-full flex items-center gap-3 px-5 sm:px-6 py-3.5 text-left hover:bg-[var(--hover-2)] transition-colors"
                  >
                    <span className="font-mono text-xs text-[var(--text-muted)] shrink-0">
                      #{t.number}
                    </span>

                    <span className="flex-1 text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)]">
                      {t.title}
                    </span>

                    <span className="px-2.5 py-1 rounded-full bg-[var(--hover-2)] text-[11px] text-[var(--text-secondary)] shrink-0">
                      {t.status}
                    </span>

                    <ChevronRight className="w-4 h-4 shrink-0 text-[var(--text-disabled)] group-hover:text-[var(--accent)]" />
                  </Link>
                ))}
              </div>
            )}
          </SectionCard>

          {/* 3.4 Задачи на этапе */}
          <SectionCard
            title="Задачи на этапе"
            description={
              loadingStageTasks
                ? 'Загружаем список задач...'
                : `${stageTasks.length} задач`
            }
            icon={CheckCircle2}
            action={
              <Link
                to={`/tasks/new?project_id=${projectId}&stage_id=${stage.id}`}
                state={{ origin: 'stage' }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent)]/90 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Создать задачу
              </Link>
            }
          >
            {loadingStageTasks ? (
              <div className="p-5 sm:p-6 flex items-center gap-3 text-sm text-[var(--text-muted)]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Загружаем задачи...</span>
              </div>
            ) : !stageTasks.length ? (
              <EmptyState
                icon={CheckCircle2}
                title="Задач нет"
                description="К этому этапу пока не привязано ни одной задачи."
              />
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {stageTasks.map((t: any) => {
                  const statusKey = t.status as TaskStatus;
                  const statusLabel = ST_LABEL[statusKey] ?? t.status ?? '—';

                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        window.open(
                          `/tasks?ticket_id=${t.ticket_id ?? ''}`,
                          '_blank',
                        )
                      }
                      className="group w-full flex items-center gap-3 px-5 sm:px-6 py-3.5 text-left hover:bg-[var(--hover-2)] transition-colors"
                    >
                      <span className="font-mono text-xs text-[var(--text-muted)] shrink-0">
                        #{t.number}
                      </span>

                      <span className="flex-1 text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)]">
                        {t.title}
                      </span>

                      <span className="px-2.5 py-1 rounded-full bg-[var(--hover-2)] text-[11px] text-[var(--text-secondary)] shrink-0">
                        {statusLabel}
                      </span>

                      <ChevronRight className="w-4 h-4 shrink-0 text-[var(--text-disabled)] group-hover:text-[var(--accent)]" />
                    </button>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* RIGHT / SIDEBAR */}
        <aside className="space-y-5 xl:sticky xl:top-5">
          {/* 4.1 Управление этапом (статус + действия) */}
          <SectionCard
            title="Управление этапом"
            description="Состояние этапа и доступные действия"
            icon={Flag}
          >
            <div className="p-5 space-y-4">
              {/* Текущий статус */}
              <div
                className={`flex items-center gap-3 rounded-xl border ${config.border} ${config.bg} p-3.5`}
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-[var(--bg-card)] flex items-center justify-center ${config.text}`}
                >
                  <config.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Текущий статус</p>
                  <p className={`mt-1 text-sm font-semibold ${config.text}`}>
                    {config.label}
                  </p>
                </div>
              </div>

              {/* Действия */}
              <div className="space-y-2">
                {canStart && (
                  <StageActionButton
                    primary
                    disabled={busy}
                    onClick={() => void onAction('start')}
                    Icon={PlayCircle}
                    label="Начать этап"
                  />
                )}

                {canResume && (
                  <StageActionButton
                    primary
                    disabled={busy}
                    onClick={() => void onAction('resume')}
                    Icon={PlayCircle}
                    label="Возобновить"
                  />
                )}

                {canComplete && (
                  <StageActionButton
                    primary
                    disabled={busy}
                    onClick={() => void onAction('complete')}
                    Icon={CheckCircle2}
                    label="Завершить этап"
                  />
                )}

                {canPause && (
                  <StageActionButton
                    disabled={busy}
                    onClick={() => void onAction('pause')}
                    Icon={PauseCircle}
                    label="Поставить на паузу"
                  />
                )}

                {canSkip && (
                  <StageActionButton
                    disabled={busy}
                    onClick={() => void onAction('skip')}
                    Icon={SkipForward}
                    label="Пропустить этап"
                  />
                )}

                {!canStart && !canPause && !canResume && !canComplete && !canSkip && (
                  <p className="py-2.5 text-center text-sm text-[var(--text-muted)]">
                    Сейчас нет доступных действий
                  </p>
                )}
              </div>
            </div>
          </SectionCard>

          {/* 4.2 Ответственный */}
          <SectionCard title="Ответственный" icon={User}>
            <div className="p-5">
              {responsible ? (
                <div className="flex items-center gap-3">
                  <Avatar name={responsible.full_name} size="lg" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {responsible.full_name}
                    </p>
                    {responsible.email && (
                      <p className="mt-1 text-xs text-[var(--text-muted)] truncate">
                        {responsible.email}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">Не назначен</p>
              )}
            </div>
          </SectionCard>

          {/* 4.3 Исполнители */}
          <SectionCard
            title="Исполнители"
            description={`${assigneeIds.length} назначено`}
            icon={Users}
            action={
              <button
                type="button"
                onClick={() => setAssigneesOpen(true)}
                className="p-2 rounded-lg bg-[var(--hover-2)] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                title="Управление исполнителями"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            }
          >
            <div className="p-5 space-y-3">
              {!assigneeIds.length ? (
                <div className="py-5 text-center">
                  <Users className="w-8 h-8 mx-auto text-[var(--text-disabled)]" />
                  <p className="mt-3 text-sm text-[var(--text-muted)]">
                    Исполнители не назначены
                  </p>
                </div>
              ) : (
                assigneeIds.map(id => {
                  const employee = users[id];
                  return (
                    <div key={id} className="flex items-center gap-3">
                      <Avatar name={employee?.full_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {employee?.full_name ?? 'Пользователь'}
                        </p>
                        {employee?.email && (
                          <p className="text-xs text-[var(--text-muted)] truncate">
                            {employee.email}
                          </p>
                        )}
                      </div>
                      {id === currentUserId && (
                        <span className="text-[11px] px-2 py-1 rounded-md bg-[var(--hover-2)] text-[var(--text-muted)]">
                          Вы
                        </span>
                      )}
                    </div>
                  );
                })
              )}

              <button
                type="button"
                onClick={() => setAssigneesOpen(true)}
                className="w-full flex items-center justify-center gap-2 mt-2.5 px-4 py-3 rounded-xl border border-dashed border-[var(--border-color)] text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)] transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                {assigneeIds.length ? 'Изменить исполнителей' : 'Назначить исполнителей'}
              </button>
            </div>
          </SectionCard>

          {/* 4.4 Служебная информация */}
          <SectionCard title="Информация" icon={Info}>
            <div className="p-5 space-y-4 text-xs">
              {[
                { label: 'Порядок этапа', value: `${stage.execution_order} из ${totalStages}` },
                { label: 'Создан', value: formatDateTime(stage.created_at) },
                { label: 'Обновлён', value: formatDateTime(stage.updated_at) },
              ].map(item => (
                <div
                  key={item.label}
                  className="flex items-start justify-between gap-3"
                >
                  <span className="text-[var(--text-muted)]">{item.label}</span>
                  <span className="text-[var(--text-secondary)] text-right">
                    {item.value}
                  </span>
                </div>
              ))}

              <div className="pt-3 border-t border-[var(--border-color)]">
                <p className="text-[var(--text-muted)]">ID этапа</p>
                <p className="mt-1 font-mono break-all text-[var(--text-secondary)]">
                  {stage.id}
                </p>
              </div>
            </div>
          </SectionCard>
        </aside>
      </div>

      {/* 5. Модалка выбора исполнителей */}
      <AssigneesModal
        open={assigneesOpen}
        users={users}
        selectedIds={assigneeIds}
        currentUserId={currentUserId}
        saving={savingAssignees}
        onSave={saveAssignees}
        onClose={() => setAssigneesOpen(false)}
      />
    </motion.div>
  );
}
