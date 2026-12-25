import { useMemo } from 'react';
import type { TaskStatus } from '@/entities/types';
import type { TaskAnalyticsProps } from './types';
import { STATUS_ORDER } from './config';
import { toNumber, isCurrentlyOverdue, wasCompletedLate, getCycleTimeHours } from '../lib/helpers';

export function useTaskAnalyticsModel({tasks, loading, refreshing, error, load, onTaskOpen}: TaskAnalyticsProps) {
  const analytics =
    useMemo(() => {
      let planned = 0;
      let actual = 0;

      let done = 0;
      let overdue = 0;
      let completedLate = 0;
      let currentlyWorking = 0;

      const cycleTimes: number[] =
        [];

      const statusCounts =
        Object.fromEntries(
          STATUS_ORDER.map(
            (status) => [
              status,
              0,
            ],
          ),
        ) as Record<
          TaskStatus,
          number
        >;

      for (
        const task of tasks
      ) {
        planned += toNumber(
          task.estimated_hours,
        );

        actual += toNumber(
          task.actual_hours,
        );

        statusCounts[
          task.status
        ] =
          (statusCounts[
            task.status
          ] ?? 0) + 1;

        if (
          task.status === 'done'
        ) {
          done += 1;
        }

        if (
          isCurrentlyOverdue(
            task,
          )
        ) {
          overdue += 1;
        }

        if (
          wasCompletedLate(task)
        ) {
          completedLate += 1;
        }

        if (
          task.status === 'in_progress' && task.working_since
        ) {
          currentlyWorking += 1;
        }

        const cycle =
          getCycleTimeHours(
            task,
          );

        if (cycle != null) {
          cycleTimes.push(
            cycle,
          );
        }
      }

      const variance =
        actual - planned;

      const variancePercent =
        planned > 0
          ? (variance /
            planned) *
          100
          : 0;

      const completionPercent =
        tasks.length > 0
          ? (done /
            tasks.length) *
          100
          : 0;

      const averageCycleHours =
        cycleTimes.length > 0
          ? cycleTimes.reduce(
            (sum, value) =>
              sum + value,
            0,
          ) /
          cycleTimes.length
          : null;

      const tasksWithVariance =
        tasks
          .filter((task) => {
            const planned = toNumber(
              task.estimated_hours,
            );

            const actual = toNumber(
              task.actual_hours,
            );

            return planned > 0 && actual > 0;
          })
          .map((task) => {
            const planned = toNumber(
              task.estimated_hours,
            );

            const actual = toNumber(
              task.actual_hours,
            );

            const variance =
              actual - planned;

            const percent =
              planned > 0
                ? (variance / planned) * 100
                : 0;

            return {
              task,
              planned,
              actual,
              variance,
              percent,
            };
          })
          .sort((a, b) => {
            /*
             * Сначала задачи с превышением.
             * Чем больше дополнительных часов —
             * тем выше задача.
             */
            const aOver = a.variance > 0;
            const bOver = b.variance > 0;

            if (aOver && !bOver) return -1;
            if (!aOver && bOver) return 1;

            /*
             * Среди превышений:
             * самое большое превышение сверху.
             */
            if (aOver && bOver) {
              return b.variance - a.variance;
            }

            /*
             * Среди выполненных в пределах плана
             * сначала показываем те, что были
             * ближе всего к плану.
             *
             * Например:
             * -1 ч будет раньше -19 ч.
             */
            return b.variance - a.variance;
          });

      return {
        planned,
        actual,

        variance,
        variancePercent,

        done,
        overdue,
        completedLate,
        currentlyWorking,

        completionPercent,
        averageCycleHours,

        statusCounts,
        tasksWithVariance,
      };
    }, [tasks]);

  return {
    loading, error, load, analytics, refreshing, tasks, onTaskOpen,
  };
}
