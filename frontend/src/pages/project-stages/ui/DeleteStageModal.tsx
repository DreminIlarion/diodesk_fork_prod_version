import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, Loader2 } from 'lucide-react';
import type { ProjectStageResponse } from '@/entities/types';

/* ═══════════════════════════════════════════════════════════════
   DELETE CONFIRMATION
   ═══════════════════════════════════════════════════════════════ */
export function DeleteStageModal({ stage, loading, onConfirm, onClose }: {
  stage: ProjectStageResponse; loading: boolean;
  onConfirm: () => Promise<void>; onClose: () => void;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && !loading) onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [loading, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[350] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={() => !loading && onClose()} />
      <div role="dialog" aria-modal="true" aria-label="Удаление этапа" className="relative w-full max-w-[440px] rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] overflow-hidden" style={{ boxShadow: 'var(--shadow-lg)' }}>
        <div className="px-7 pt-8 text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center">
            <Trash2 className="w-7 h-7 text-[var(--accent)]" />
          </div>
          <h2 className="mt-5 text-xl font-bold text-[var(--text-primary)]">Удалить этап?</h2>
          <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
            Этап «<span className="font-semibold text-[var(--text-primary)]">{stage.name}</span>» будет удалён без возможности восстановления.
          </p>
        </div>
        <div className="flex gap-3 p-6 mt-3">
          <button onClick={onClose} disabled={loading} className="flex-1 px-4 py-3 rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] text-sm font-medium text-[var(--text-primary)] disabled:opacity-50">
            Отмена
          </button>
          <button onClick={() => void onConfirm()} disabled={loading} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--accent)] text-sm font-semibold text-white disabled:opacity-50">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            {loading ? 'Удаление...' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
