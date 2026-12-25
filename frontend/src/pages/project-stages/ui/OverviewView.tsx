import { motion } from 'framer-motion';
import { ChevronRight, Plus, Calendar, Clock, AlertTriangle, CheckCircle2, PlayCircle,
  Milestone, Flag, Target, ListChecks, Activity } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type StageStatus } from '../model/types';
import { sortStages, effectiveStatus, isOverPlan, formatShort, shortName, formatDate,
  stageWorkdays } from '../lib/helpers';
import { SectionCard } from './SectionCard';
import { EmptyState } from './EmptyState';
import { StageNumber } from './StageNumber';
import { StatusBadge } from './StatusBadge';
import { Avatar } from './Avatar';
import { AssigneeAvatars } from './AssigneeAvatars';
import { STATUS } from '../model/config';

/* ═══════════════════════════════════════════════════════════════
   OVERVIEW — PROJECT SUMMARY
   ═══════════════════════════════════════════════════════════════ */
export function OverviewView({ stages, users, onOpen, onCreate }: {
  stages: ProjectStageResponse[];
  users: UsersMap;
  onOpen: (stage: ProjectStageResponse) => void;
  onCreate: () => void;
}) {
  const total = stages.length;
  const completed = stages.filter(s => s.status === 'completed');
  const active = sortStages(stages.filter(s => s.status === 'active'));
  const paused = stages.filter(s => s.status === 'on_hold');
  const overdue = stages.filter(s => effectiveStatus(s) === 'overdue');
  const planned = sortStages(stages.filter(s => s.status === 'planned'));
  const progress = total ? Math.round(completed.length / total * 100) : 0;

  const nextStage = planned[0];

  const stats = [
    { label: 'Всего этапов', value: total, icon: Milestone, color: 'text-[var(--text-primary)]', bg: 'bg-[var(--hover-2)]' },
    { label: 'Завершено', value: completed.length, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'В работе', value: active.length, icon: PlayCircle, color: 'text-[var(--status-progress-text)]', bg: 'bg-[var(--warning)]/10' },
    { label: 'Просрочено', value: overdue.length, icon: AlertTriangle, color: 'text-[var(--accent)]', bg: 'bg-[var(--accent-soft)]' },
  ];

  if (!total) {
    return (
      <SectionCard title="Сводка проекта" description="Текущее состояние выполнения этапов" icon={Activity}>
        <EmptyState icon={Milestone} title="Пока нечего показывать"
          description="Создайте первый этап, чтобы начать отслеживать ход проекта."
          action={<ActionButton onClick={onCreate}><Plus className="w-4 h-4" /> Создать этап</ActionButton>}
        />
      </SectionCard>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">

      {/* KPI */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(item => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-[var(--text-muted)]">{item.label}</p>
                  <p className="mt-3 text-3xl font-bold text-[var(--text-primary)] tabular-nums">{item.value}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${item.bg}`}>
                  <Icon className={`w-5 h-5 ${item.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_350px] gap-6 items-start">

        {/* MAIN */}
        <div className="space-y-6">

          <SectionCard
            title="Сейчас в работе"
            description={active.length ? `${active.length} активных этапов` : 'Активных этапов нет'}
            icon={PlayCircle}
          >
            {!active.length ? (
              <EmptyState icon={Clock} title="Нет активных этапов" description="Запущенные этапы будут отображаться здесь." />
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {active.map(stage => {
                  const responsible = stage.responsible_id ? users[stage.responsible_id] : null;
                  const late = isOverPlan(stage);

                  return (
                    <button key={stage.id} onClick={() => onOpen(stage)}
                      className="group w-full text-left px-6 py-5 hover:bg-[var(--hover-2)] transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <StageNumber order={stage.execution_order} />
                            <StatusBadge status="active" small />
                            {late && <StatusBadge status="overdue" small />}
                          </div>
                          <h3 className="text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                            {stage.name}
                          </h3>
                          <p className="mt-2 text-sm text-[var(--text-muted)] line-clamp-2">
                            {stage.description || 'Описание не заполнено'}
                          </p>
                        </div>
                        <ChevronRight className="w-5 h-5 shrink-0 text-[var(--text-disabled)] group-hover:text-[var(--accent)]" />
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 pt-4 border-t border-[var(--border-color)]">
                        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                          <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
                          {formatShort(stage.planned_start)} — {formatShort(stage.planned_end)}
                        </div>

                        {responsible && (
                          <div className="flex items-center gap-2">
                            <Avatar name={responsible.full_name} src={responsible.avatar_url} size="xs" />
                            <span className="text-xs text-[var(--text-secondary)]">{shortName(responsible.full_name)}</span>
                          </div>
                        )}

                        <AssigneeAvatars ids={stage.assignee_ids} users={users} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {/* ATTENTION */}
          {(overdue.length > 0 || paused.length > 0) && (
            <SectionCard title="Требуют внимания" description="Просроченные и приостановленные этапы" icon={AlertTriangle}>
              <div className="divide-y divide-[var(--border-color)]">
                {[...new Map([...overdue, ...paused].map(s => [s.id, s])).values()].map(stage => (
                  <button key={stage.id} onClick={() => onOpen(stage)}
                    className="group flex items-center gap-4 w-full px-6 py-4 text-left hover:bg-[var(--hover-2)] transition-colors">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${STATUS[effectiveStatus(stage)].dot}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{stage.name}</p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {stage.status === 'on_hold' ? 'Выполнение приостановлено' :
                          `Плановое окончание: ${formatDate(stage.planned_end)}`}
                      </p>
                    </div>
                    <StatusBadge status={effectiveStatus(stage)} small />
                    <ChevronRight className="w-4 h-4 text-[var(--text-disabled)] group-hover:text-[var(--accent)] shrink-0" />
                  </button>
                ))}
              </div>
            </SectionCard>
          )}

          {/* ALL STAGES */}
          <SectionCard title="План выполнения" description="Последовательность этапов проекта" icon={ListChecks}>
            <div className="divide-y divide-[var(--border-color)]">
              {sortStages(stages).map(stage => {
                const cfg = STATUS[stage.status];
                const Icon = cfg.icon;

                return (
                  <button key={stage.id} onClick={() => onOpen(stage)}
                    className="group w-full flex items-center gap-4 px-6 py-4 text-left hover:bg-[var(--hover-2)] transition-colors">
                    <div className={`w-10 h-10 rounded-xl ${cfg.bg} flex items-center justify-center shrink-0`}>
                      <Icon className={`w-5 h-5 ${cfg.text}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        <span className="text-[var(--text-muted)] mr-2">#{stage.execution_order}</span>
                        {stage.name}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
  {formatShort(stage.planned_start)} — {formatShort(stage.planned_end)}
 {(() => {
  const wd = stageWorkdays(stage);
  return wd != null ? ` · ${wd} дн. / ${wd * 8} ч` : null;
})()}
</p>
                    </div>
                    <span className={`hidden sm:block text-xs font-medium ${cfg.text}`}>{cfg.label}</span>
                    <ChevronRight className="w-4 h-4 text-[var(--text-disabled)] group-hover:text-[var(--accent)] shrink-0" />
                  </button>
                );
              })}
            </div>
          </SectionCard>
        </div>

        {/* SIDEBAR */}
        <aside className="space-y-5 xl:sticky xl:top-5">

          <SectionCard title="Общий прогресс" icon={Target}>
            <div className="p-6">
              <div className="relative w-36 h-36 mx-auto">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="var(--hover-3)" strokeWidth="9" />
                  <motion.circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke="var(--accent)" strokeWidth="9" strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 42}
                    initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                    animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - progress / 100) }}
                    transition={{ duration: 0.8 }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-[var(--text-primary)]">{progress}%</span>
                  <span className="text-xs text-[var(--text-muted)]">{completed.length} из {total}</span>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[var(--border-color)] space-y-3">
                {([
                  ['completed', completed.length],
                  ['active', active.length],
                  ['on_hold', paused.length],
                  ['planned', planned.length],
                ] as [StageStatus, number][]).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                      <span className={`w-2.5 h-2.5 rounded-full ${STATUS[status].dot}`} />
                      {STATUS[status].label}
                    </span>
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>

          {nextStage && (
            <SectionCard title="Следующий этап" icon={Flag}>
              <button onClick={() => onOpen(nextStage)}
                className="group w-full text-left p-5 hover:bg-[var(--hover-2)] transition-colors">
                <div className="flex items-center gap-2">
                  <StageNumber order={nextStage.execution_order} />
                  <StatusBadge status="planned" small />
                </div>
                <p className="mt-3 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                  {nextStage.name}
                </p>
                <p className="mt-2 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatShort(nextStage.planned_start)} — {formatShort(nextStage.planned_end)}
                </p>
                <div className="mt-4 pt-4 border-t border-[var(--border-color)] flex items-center justify-between">
                  <span className="text-xs text-[var(--text-muted)]">Исполнители</span>
                  <AssigneeAvatars ids={nextStage.assignee_ids} users={users} />
                </div>
              </button>
            </SectionCard>
          )}
        </aside>
      </div>
    </motion.div>
  );
}
