import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Clock, Timer, AlertTriangle, CheckCircle2, PlayCircle, Users,
  BarChart3, Info, Activity } from 'lucide-react';
import type { ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type StageStatus } from '../model/types';
import { effectiveStatus, isOverPlan, overrunDays, sortStages, formatDate } from '../lib/helpers';
import { SectionCard } from './SectionCard';
import { EmptyState } from './EmptyState';
import { STATUS } from '../model/config';
import { Avatar } from './Avatar';
import { StageNumber } from './StageNumber';

/* ═══════════════════════════════════════════════════════════════
   ANALYTICS
   ═══════════════════════════════════════════════════════════════ */
export function AnalyticsView({ stages, users, onOpen }: {
  stages: ProjectStageResponse[];
  users: UsersMap;
  onOpen: (stage: ProjectStageResponse) => void;
}) {
  const total = stages.length;
  const completed = stages.filter(s => s.status === 'completed').length;
  const active = stages.filter(s => s.status === 'active').length;
  const overdue = stages.filter(s => effectiveStatus(s) === 'overdue');
  const late = stages.filter(s => isOverPlan(s));

  const progress = total ? Math.round(completed / total * 100) : 0;

  const durations = stages
    .map(s => s.planned_duration_days)
    .filter((n): n is number => n != null && n > 0);

  const averageDuration = durations.length
    ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
    : 0;

  const totalOverrun = stages.reduce((sum, s) => sum + overrunDays(s), 0);

  const employeeStats = useMemo(() => {
    const map = new Map<string, { id: string; name: string; total: number; active: number; completed: number }>();

    stages.forEach(stage => {
      (stage.assignee_ids ?? []).forEach(id => {
        if (!map.has(id)) {
          map.set(id, {
            id,
            name: users[id]?.full_name ?? 'Неизвестный сотрудник',
            total: 0,
            active: 0,
            completed: 0,
          });
        }

        const entry = map.get(id)!;
        entry.total++;

        if (stage.status === 'active') entry.active++;
        if (stage.status === 'completed') entry.completed++;
      });
    });

    return [...map.values()].sort((a, b) => b.total - a.total);
  }, [stages, users]);

  const statusDistribution = (['completed', 'active', 'on_hold', 'planned', 'skipped'] as StageStatus[])
    .map(status => ({
      status,
      count: stages.filter(s => s.status === status).length,
    }))
    .filter(item => item.count > 0);

  if (!total) {
    return (
      <SectionCard title="Аналитика" icon={BarChart3}>
        <EmptyState icon={BarChart3} title="Недостаточно данных" description="Аналитика появится после создания этапов." />
      </SectionCard>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">

      {/* MAIN STATS */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Выполнено', value: `${progress}%`, desc: `${completed} из ${total} этапов`, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'В работе', value: active, desc: 'Активных этапов', icon: PlayCircle, color: 'text-[var(--status-progress-text)]', bg: 'bg-[var(--warning)]/10' },
          { label: 'Просрочено', value: overdue.length, desc: 'Требуют внимания', icon: AlertTriangle, color: 'text-[var(--accent)]', bg: 'bg-[var(--accent-soft)]' },
          { label: 'Средняя длительность', value: `${averageDuration} дн. / ${averageDuration * 8} ч`, desc: 'Плановая', icon: Clock, color: 'text-amber-500', bg: 'bg-amber-500/10' },
        ].map(item => {
          const Icon = item.icon;

          return (
            <div key={item.label} className="rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-[var(--text-muted)]">{item.label}</p>
                  <p className="mt-3 text-3xl font-bold text-[var(--text-primary)]">{item.value}</p>
                  <p className="mt-2 text-xs text-[var(--text-muted)]">{item.desc}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${item.bg}`}>
                  <Icon className={`w-5 h-5 ${item.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* STATUS DISTRIBUTION */}
        <SectionCard title="Состояние этапов" description="Распределение по статусам" icon={Activity}>
          <div className="p-6 space-y-5">
            {statusDistribution.map(({ status, count }) => {
              const cfg = STATUS[status];
              const percent = Math.round(count / total * 100);

              return (
                <div key={status}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                      <span className={`w-2.5 h-2.5 rounded-full ${cfg.dot}`} />
                      {cfg.label}
                    </span>
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {count} <span className="text-[var(--text-muted)] font-normal">({percent}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--hover-2)] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percent}%` }}
                      transition={{ duration: 0.6 }}
                      className={`h-full rounded-full ${cfg.bar}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>

        {/* TIMING */}
        <SectionCard title="Соблюдение сроков" description="Плановые показатели и отклонения" icon={Timer}>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                <p className="text-xs text-[var(--text-muted)]">С превышением</p>
                <p className="mt-2 text-3xl font-bold text-[var(--accent)]">{late.length}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">этапов</p>
              </div>
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                <p className="text-xs text-[var(--text-muted)]">Всего превышено</p>
                <p className="mt-2 text-3xl font-bold text-[var(--text-primary)]">{totalOverrun}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">дней</p>
              </div>
            </div>

            <div className="mt-5 p-4 rounded-xl bg-[var(--hover-2)]">
              <div className="flex items-start gap-3">
                <Info className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                <p className="text-xs leading-6 text-[var(--text-muted)]">
                  Превышение рассчитывается по фактической дате завершения или текущей дате для выполняемых этапов относительно планового окончания.
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* EMPLOYEE LOAD */}
      <SectionCard title="Загрузка исполнителей" description="Распределение этапов между сотрудниками" icon={Users}>
        {!employeeStats.length ? (
          <EmptyState icon={Users} title="Исполнители не назначены" description="Назначьте сотрудников на этапы, чтобы увидеть распределение нагрузки." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--hover-1)]">
                  {['Сотрудник', 'Всего этапов', 'В работе', 'Завершено', 'Нагрузка'].map(label => (
                    <th key={label} className="px-6 py-4 text-left text-xs font-semibold text-[var(--text-muted)]">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {employeeStats.map(employee => {
                  const maxLoad = Math.max(...employeeStats.map(e => e.total), 1);

                  return (
                    <tr key={employee.id} className="border-b last:border-0 border-[var(--border-color)] hover:bg-[var(--hover-2)]">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={employee.name} src={users[employee.id]?.avatar_url} size="sm" />
                          <span className="text-sm font-medium text-[var(--text-primary)]">{employee.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-[var(--text-primary)]">{employee.total}</td>
                      <td className="px-6 py-4 text-sm text-[var(--status-progress-text)]">{employee.active}</td>
                      <td className="px-6 py-4 text-sm text-emerald-500">{employee.completed}</td>
                      <td className="px-6 py-4 w-[200px]">
                        <div className="h-2 rounded-full bg-[var(--hover-3)] overflow-hidden">
                          <div className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${employee.total / maxLoad * 100}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* PROBLEM STAGES */}
      {late.length > 0 && (
        <SectionCard title="Этапы с отклонениями" description="Превышение плановых сроков" icon={AlertTriangle}>
          <div className="divide-y divide-[var(--border-color)]">
            {sortStages(late).map(stage => (
              <button key={stage.id} onClick={() => onOpen(stage)}
                className="group w-full flex items-center gap-4 px-6 py-4 text-left hover:bg-[var(--hover-2)] transition-colors">
                <StageNumber order={stage.execution_order} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)]">
                    {stage.name}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Плановое окончание: {formatDate(stage.planned_end)}
                  </p>
                </div>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                  +{overrunDays(stage)} дн.
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--text-disabled)] group-hover:text-[var(--accent)]" />
              </button>
            ))}
          </div>
        </SectionCard>
      )}
    </motion.div>
  );
}
