import { useState, useEffect } from 'react';
import { XCircle, Loader2 } from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// МОДАЛКА: Отклонение
// ═══════════════════════════════════════════════════════════════════════════
export function RejectModal({
  timesheetName, loading, onConfirm, onClose,
}: { timesheetName: string; loading: boolean; onConfirm: (reason: string) => void; onClose: () => void; }) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !loading) onClose(); };
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose, loading]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !loading && onClose()} />
      <div className="relative w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
        style={{ boxShadow: 'var(--shadow-lg)' }}>
        <div className="pt-8 flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <XCircle className="w-8 h-8 text-red-400" />
          </div>
        </div>
        <div className="px-7 pt-5 pb-2 text-center">
          <h2 className="text-xl font-bold text-[var(--text-primary)] mb-3">Отклонить ЛУРВ?</h2>
          <p className="text-sm text-[var(--text-primary)]/60">
            «<span className="font-semibold text-[var(--text-primary)]">{timesheetName}</span>»
          </p>
        </div>
        <div className="px-6 pt-4">
          <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Причина отклонения *</label>
          <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
            placeholder="Укажите причину..."
            className="w-full px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                       text-[var(--text-primary)] text-sm resize-none focus:outline-none focus:border-[var(--accent)]/30" />
        </div>
        <div className="flex gap-3 p-6">
          <button onClick={onClose} disabled={loading}
            className="flex-1 px-4 py-3 rounded-xl bg-[var(--hover-2)] text-[var(--text-primary)]/70 text-base font-medium">
            Отмена
          </button>
          <button onClick={() => onConfirm(reason)} disabled={loading || !reason.trim()}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl
                       bg-red-600/20 border border-red-600/30 text-red-400 text-base font-medium disabled:opacity-40">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
            Отклонить
          </button>
        </div>
      </div>
    </div>
  );
}
