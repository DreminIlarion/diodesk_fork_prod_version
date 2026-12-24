import { useEffect, useState } from 'react';
import type { TaskViewItem } from '../model/types';

export function useWorkClock(running: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running]);
  return now;
}

export function workMinutes(task: TaskViewItem) {
  return Math.round(Math.max(0,Number(task.actual_hours) || 0) * 60);
}

export function runningTime(task: TaskViewItem, now: number) {
  if (task.status !== 'in_progress') return '';
  const start = Date.parse(task.working_since || '');
  if (!Number.isFinite(start)) return '';
  const minutes = Math.floor(Math.max(0, now - start) / 60000);
  return minutes ? duration(minutes) : '< 1 мин';
}

export function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  return [hours && hours + ' ч', minutes % 60 && minutes % 60 + ' мин'].filter(Boolean).join(' ') || '0 мин';
}

export function TaskTime({task}: {task: TaskViewItem}) {
  const now = useWorkClock(task.status === 'in_progress' && !!task.working_since);
  const timer = runningTime(task,now);
  const seconds = Math.max(0,Number(task.actual_hours) || 0) * 3600;
  const recorded = seconds > 0 && seconds < 60
    ? (seconds < 1 ? '< 1 с' : Math.floor(seconds) + ' с')
    : duration(workMinutes(task));
  return <span>{seconds > 0 || !timer ? recorded : null}
    {timer && <small className="block">Таймер · {timer}</small>}
  </span>;
}
