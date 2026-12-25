import { canReviewTask } from '@/entities/session/model/taskAccess';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useState, useEffect } from 'react';
import { Loader2, Eye, UserCheck } from 'lucide-react';
import type { SimpleUser, CounterpartyCustomer } from '@/entities/types';
import { type TaskViewItem, type DDOpt } from '../model/types';
import { SelectDD } from './SelectDD';

export function ReviewModal({ task, umap, loading, onClose, onOk }: {
  task: TaskViewItem;
  umap: Map<string, SimpleUser | CounterpartyCustomer>;
  loading: boolean;
  onClose: () => void;
  onOk: (reviewerId: string) => Promise<void>;
}) {
  const actorId = useAuthStore(s => s.user?.id);
  const [rid, setRid] = useState('');
  const opts: DDOpt[] = Array.from(umap.values()).filter(canReviewTask)
    .filter((u) => u.id !== task.assignee_id && u.id !== actorId)  // ← исключаем исполнителя
    .map((u) => ({
      value: u.id,
      label: u.full_name || u.username || u.email,
      sublabel: u.email,
    }));

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !loading) onClose(); };
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose, loading]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !loading && onClose()} />
      <div className="relative w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--status-agreement-bg)] flex items-center justify-center">
              <Eye className="w-5 h-5 text-[var(--status-agreement-text)]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Отправить на проверку</h2>
              <p className="text-sm text-[var(--text-primary)]/50">Проверять могут администраторы, поддержка и разработчики. Вы и исполнитель исключены.</p>
            </div>
          </div>
        </div>
        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-[var(--hover-2)] p-3 border border-[var(--border-color)]">
            <span className="text-xs font-mono text-[var(--status-agreement-text)] bg-[var(--status-agreement-bg)] px-1.5 py-0.5 rounded border border-[var(--status-agreement-border)]">{task.number}</span>
            <p className="text-sm font-medium text-[var(--text-primary)] mt-1.5">{task.title}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)]/60 mb-1.5">
              Проверяющий <span className="text-red-400">*</span>
            </label>
            <SelectDD
              value={rid}
              onChange={setRid}
              options={opts}
              placeholder="Выберите проверяющего"
              icon={UserCheck}
              searchable
            />
          </div>
        </div>
        <div className="flex justify-end gap-2.5 px-5 py-3.5 border-t border-[var(--border-color)] bg-[var(--hover-1)]">
          <button onClick={onClose} disabled={loading} className="px-4 py-2 rounded-xl bg-[var(--hover-2)] text-[var(--text-primary)]/70 text-sm font-medium hover:bg-[var(--hover-3)] disabled:opacity-50">
            Отмена
          </button>
          <ActionButton onClick={() => onOk(rid)} disabled={!rid || loading} className="flex items-center gap-2 px-5 py-2 rounded-xl disabled:opacity-40">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
            Отправить
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
