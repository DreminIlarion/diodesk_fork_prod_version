import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Archive } from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════
   ARCHIVE MODAL
═══════════════════════════════════════════════════════════════ */
export function ArchiveModal({
  projectName,
  loading,
  onConfirm,
  onClose,
}: {
  projectName: string;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) onClose();
    };

    document.addEventListener('keydown', handler);

    return () => document.removeEventListener('keydown', handler);
  }, [loading, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !loading && onClose()}
      />

      <div
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="px-7 pt-8 text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center">
            <Archive className="w-8 h-8 text-amber-500" />
          </div>

          <h2 className="mt-5 text-xl font-bold text-[var(--text-primary)]">
            Архивировать проект?
          </h2>

          <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
            Проект{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              «{projectName}»
            </span>{' '}
            будет архивирован.
          </p>
        </div>

        <div className="mt-3 flex gap-3 p-6">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] px-4 py-3 text-sm font-medium text-[var(--text-secondary)]"
          >
            Отмена
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-500"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Archive className="w-4 h-4" />
            )}
            Архивировать
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
