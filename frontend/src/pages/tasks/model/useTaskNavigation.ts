import { useEffect, useRef, useState } from 'react';
import { tasksApi } from '@/entities/api/client';
import { parentIdOf } from '../lib/taskHierarchy';
import type { TaskViewItem } from './types';

export function useTaskNavigation(initial: TaskViewItem) {
  const [history, setHistory] = useState([initial]);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const current = history[history.length - 1];

  useEffect(() => () => request.current?.abort(), []);

  function back() {
    request.current?.abort();
    setPending(null);
    setError('');
    setHistory(items => items.length > 1 ? items.slice(0, -1) : items);
  }

  async function open(id: string) {
    if (id === current.id) return;
    request.current?.abort();
    setError('');
    const previous = history.findIndex(task => task.id === id);
    if (previous >= 0) {
      setPending(null);
      setHistory(history.slice(0, previous + 1));
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setPending(id);
    try {
      const task = await tasksApi.getById(id, controller.signal);
      if (controller.signal.aborted) return;
      const parent = history.find(item => item.id === parentIdOf(task));
      setHistory([...history, { ...task, parentSummary: parent }]);
    } catch {
      if (!controller.signal.aborted) setError('Не удалось открыть задачу. Проверьте доступ и повторите попытку.');
    } finally {
      if (!controller.signal.aborted) setPending(null);
    }
  }

  return { current, previous: history[history.length - 2], open, back, pending, error };
}
