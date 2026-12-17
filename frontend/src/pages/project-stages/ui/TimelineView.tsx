import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { GanttChart, Download, CalendarDays } from 'lucide-react';
import exportTimelineToExcel from '@/features/export-timeline/exportTimelineToExcel';
import type { ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type TimelineScale } from '../model/types';
import { sortStages, parseDate, actualEnd, daysBetween, effectiveStatus, formatShort,
  stageWorkdays, isOverPlan, overrunDays } from '../lib/helpers';
import { SectionCard } from './SectionCard';
import { EmptyState } from './EmptyState';
import { STATUS } from '../model/config';

/* ═══════════════════════════════════════════════════════════════
   TIMELINE / GANTT
   ═══════════════════════════════════════════════════════════════ */
export function TimelineView({ stages, users, projectId, onOpen }: {
  stages: ProjectStageResponse[];
  users: UsersMap;
  projectId: string;
  onOpen: (stage: ProjectStageResponse) => void;
}) {
  const [scale, setScale] = useState<TimelineScale>('weeks');

  const ordered = useMemo(
    () => sortStages(stages.filter(s => s.planned_start && s.planned_end)),
    [stages],
  );

  const { minDate, maxDate, totalDays } = useMemo(() => {
    if (!ordered.length) {
      const today = new Date();
      return { minDate: today, maxDate: today, totalDays: 30 };
    }

    const dates: Date[] = [];

    ordered.forEach(s => {
      const start = parseDate(s.planned_start);
      const end = parseDate(s.planned_end);
      const actual = actualEnd(s);

      if (start) dates.push(start);
      if (end) dates.push(end);
      if (actual) dates.push(actual);
    });

    const min = new Date(Math.min(...dates.map(d => d.getTime())));
    const max = new Date(Math.max(...dates.map(d => d.getTime())));

    min.setDate(min.getDate() - 2);
    max.setDate(max.getDate() + 3);

    return {
      minDate: min,
      maxDate: max,
      totalDays: Math.max(1, daysBetween(min, max) + 1),
    };
  }, [ordered]);

  const dayWidth = scale === 'days' ? 42 : scale === 'weeks' ? 18 : 8;
  const width = totalDays * dayWidth;

  const ticks = useMemo(() => {
    const result: { date: Date; label: string; major: boolean }[] = [];
    const current = new Date(minDate);

    while (current <= maxDate) {
      if (scale === 'days') {
        result.push({
          date: new Date(current),
          label: String(current.getDate()).padStart(2, '0'),
          major: current.getDate() === 1,
        });
      } else if (scale === 'weeks') {
        if (current.getDay() === 1 || !result.length) {
          result.push({
            date: new Date(current),
            label: current.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }),
            major: current.getDate() <= 7,
          });
        }
      } else {
        if (current.getDate() === 1 || !result.length) {
          result.push({
            date: new Date(current),
            label: current.toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' }),
            major: true,
          });
        }
      }

      current.setDate(current.getDate() + 1);
    }

    return result;
  }, [minDate, maxDate, scale]);

  const today = new Date();
  const todayOffset = daysBetween(minDate, today) * dayWidth;
  const showToday = today >= minDate && today <= maxDate;

  if (!ordered.length) {
    return (
      <SectionCard title="График этапов" icon={GanttChart}>
        <EmptyState icon={CalendarDays} title="Нет этапов с датами" description="Укажите плановые сроки этапов, чтобы построить хронологию." />
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="График этапов"
      description={ordered.length === stages.length ? 'Плановые и фактические сроки' : 'Показаны этапы с обеими датами · ' + ordered.length + ' из ' + stages.length}
      icon={GanttChart}
      action={
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => exportTimelineToExcel(ordered, users, projectId)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--hover-2)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Download className="w-4 h-4" /> Excel
          </button>

          <div className="flex p-1 rounded-lg border border-[var(--border-color)] bg-[var(--hover-2)]">
            {(['days', 'weeks', 'months'] as TimelineScale[]).map(s => (
              <button key={s} onClick={() => setScale(s)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${scale === s ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}>
                {{ days: 'Дни', weeks: 'Недели', months: 'Месяцы' }[s]}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="flex overflow-hidden">

        {/* LEFT COLUMN */}
        <div className="st-gantt-names shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-card)]">
          <div className="h-12 flex items-center px-4 border-b border-[var(--border-color)]">
            <span className="text-sm font-semibold text-[var(--text-secondary)]">Этап</span>
          </div>

          {ordered.map(s => (
            <button key={s.id} onClick={() => onOpen(s)}
              className="group w-full h-[76px] flex items-center gap-3 px-4 text-left border-b border-[var(--border-color)] hover:bg-[var(--hover-2)] transition-colors">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${STATUS[effectiveStatus(s)].dot}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)]">
                  {s.execution_order}. {s.name}
                </p>
                <p className="mt-1 text-xs truncate text-[var(--text-muted)]">
  {formatShort(s.planned_start)} — {formatShort(s.planned_end)}
  {(() => {
  const wd = stageWorkdays(s);
  return wd != null ? ` · ${wd} дн. / ${wd * 8} ч` : null;
})()}
</p>
                {isOverPlan(s) && (
                  <p className="text-xs text-[var(--accent)] mt-0.5">+{overrunDays(s)} дн.</p>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* TIMELINE */}
        <div className="flex-1 min-w-0 overflow-x-auto">
          <div className="relative" style={{ width, minWidth: '100%' }}>

            {/* HEADER */}
            <div className="relative h-12 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
              {ticks.map((tick, index) => (
                <span key={index}
                  className={`absolute top-4 px-1 text-xs whitespace-nowrap ${tick.major ? 'font-semibold text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  style={{ left: daysBetween(minDate, tick.date) * dayWidth }}>
                  {tick.label}
                </span>
              ))}
            </div>

            <div className="relative">
              {/* GRID */}
              <div className="absolute inset-0 pointer-events-none">
                {ticks.map((tick, index) => (
                  <div key={index}
                    className={`absolute top-0 bottom-0 w-px ${tick.major ? 'bg-[var(--border-color)]' : 'bg-[var(--border-color)]/40'
                      }`}
                    style={{ left: daysBetween(minDate, tick.date) * dayWidth }}
                  />
                ))}
              </div>

              {/* TODAY */}
              {showToday && (
                <div className="absolute top-0 bottom-0 z-20 pointer-events-none" style={{ left: todayOffset }}>
                  <div className="w-0.5 h-full bg-[var(--accent)]" />
                  <span className="absolute top-0 left-1 whitespace-nowrap w-max px-2 py-1 rounded-md bg-[var(--accent)] text-[12px] font-semibold text-white">
                    Сегодня
                  </span>
                </div>
              )}

              {/* STAGE BARS */}
              {ordered.map((stage, index) => {
                const start = parseDate(stage.planned_start)!;
                const end = parseDate(stage.planned_end)!;
                const config = STATUS[effectiveStatus(stage)];

                const left = daysBetween(minDate, start) * dayWidth;
                const plannedWidth = Math.max(dayWidth, (daysBetween(start, end) + 1) * dayWidth);

                const actual = actualEnd(stage);
                const late = isOverPlan(stage);
                const extraWidth = late && actual ? Math.max(0, daysBetween(end, actual) * dayWidth) : 0;

                return (
                  <div key={stage.id} className="relative h-[76px] border-b border-[var(--border-color)]">

                    <motion.button
                      onClick={() => onOpen(stage)}
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: plannedWidth, opacity: 1 }}
                      transition={{ delay: index * 0.04, duration: 0.35 }}
                      className={`absolute top-1/2 -translate-y-1/2 h-9 flex items-center px-3 text-xs font-semibold text-white overflow-hidden ${late ? 'rounded-l-lg' : 'rounded-lg'
                        } ${config.bar}`}
                      style={{ left, boxShadow: 'var(--shadow-sm)' }}
                      title={stage.name}
                    >
                      <span className="truncate">{stage.name}</span>
                    </motion.button>

                    {late && extraWidth > 0 && (
                      <motion.button
                        onClick={() => onOpen(stage)}
                        initial={{ width: 0 }}
                        animate={{ width: extraWidth }}
                        transition={{ delay: index * 0.04 + 0.15, duration: 0.3 }}
                        className="absolute top-1/2 -translate-y-1/2 h-9 rounded-r-lg bg-[var(--accent)] flex items-center px-2 text-xs font-semibold text-white overflow-hidden"
                        style={{ left: left + plannedWidth }}
                      >
                        {extraWidth > 45 && <span className="truncate">+{overrunDays(stage)} дн.</span>}
                      </motion.button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5 px-5 py-3 border-t border-[var(--border-color)]">
        <span className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="w-3 h-3 rounded bg-blue-500" /> Выполнение
        </span>
        <span className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="w-3 h-3 rounded bg-[var(--accent)]" /> Превышение срока
        </span>
        <span className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="w-0.5 h-3 bg-[var(--accent)]" /> Сегодня
        </span>
      </div>
    </SectionCard>
  );
}
