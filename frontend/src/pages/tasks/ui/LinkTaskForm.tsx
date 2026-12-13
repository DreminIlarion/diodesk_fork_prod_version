import { useCallback, useState } from 'react';
import { Link2, Loader2 } from 'lucide-react';
import { tasksApi } from '@/entities/api/client';
import type { TaskBrief } from '@/entities/types';
import { AsyncDD } from './AsyncDD';

export function LinkTaskForm({ taskId, onLinked }: { taskId: string; onLinked: () => void }) {
  const [linkId, setLinkId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadTasks = useCallback(async (q: string, page: number) => {
    const filters = q ? {
      op: '$or',
      filters: ['title', 'number'].map(field => ({ field, op: '$ilike', value: `%${q}%` })),
    } : {};
    try {
      setError('');
      const result = await tasksApi.search(page, 20, filters);
      return {
        items: result.items
          .filter((task: TaskBrief) => task.id !== taskId)
          .map((task: TaskBrief) => ({ value: task.id, label: `#${task.number} · ${task.title}` })),
        hasNext: result.has_next,
      };
    } catch {
      setError('Не удалось загрузить список задач.');
      return { items: [], hasNext: false };
    }
  }, [taskId]);

  async function link() {
    setSaving(true);
    setError('');
    try {
      await tasksApi.linkRelated(taskId, linkId);
      onLinked();
    } catch {
      setSaving(false);
      setError('Не удалось связать задачи. Проверьте выбранную задачу и повторите попытку.');
    }
  }

  return (
    <div className="space-y-2 bg-[var(--hover-1)] p-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <AsyncDD value={linkId} onChange={setLinkId} loadFn={loadTasks} disabled={saving} placeholder="Номер или название задачи" />
        </div>
        <button type="button" disabled={!linkId || saving} onClick={link}
          className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--accent-dark)] disabled:opacity-50">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />} Связать
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-[var(--text-primary)]">{error}</p>}
    </div>
  );
}
