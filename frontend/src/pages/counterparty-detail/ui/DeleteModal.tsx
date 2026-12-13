import { useEffect } from 'react';
import { Trash2, Loader2, AlertTriangle } from 'lucide-react';

// ─── Модалка удаления ─────────────────────────────────────────────────────────
export function DeleteModal({
  title,
  name,
  loading,
  onConfirm,
  onClose,
}: {
  title?: string;
  name: string;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };

    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', h);
      document.body.style.overflow = '';
    };
  }, [onClose, loading]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !loading && onClose()}
      />

      <div
        className="relative w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="pt-8 flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/15 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-[var(--accent)]" />
          </div>
        </div>

        <div className="px-7 pt-5 pb-2 text-center">
          <h2 className="text-xl font-bold text-[var(--text-primary)] mb-3">
            {title || 'Удалить?'}
          </h2>

          <p className="text-base text-[var(--text-primary)]/60 leading-relaxed">
            <span className="text-[var(--text-primary)] font-semibold">
              «{name}»
            </span>{' '}
            будет удалён. Это действие нельзя отменить.
          </p>
        </div>

        <div className="flex gap-3 p-6">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/70 text-base font-medium transition-colors disabled:opacity-50"
          >
            Отмена
          </button>

          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--accent)]/20 hover:bg-[var(--accent)]/30 border border-[var(--accent)]/30 text-[var(--accent)] text-base font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}

            {loading ? 'Удаление...' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>
  );
}
