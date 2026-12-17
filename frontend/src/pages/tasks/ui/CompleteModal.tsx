import { useState, useEffect } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { type TaskViewItem } from '../model/types';
import { toNumberOrNull, fmtHours } from '../lib/taskUtils';
import { INP } from '../model/config';

/* ───────────────── complete modal ───────────────── */
export function CompleteModal({ task, loading, onClose, onOk }: {
  task: TaskViewItem;
  loading: boolean;
  onClose: () => void;
  onOk: (actualHours: number) => Promise<void>;
}) {
  const defaultActual = toNumberOrNull(task.actual_hours ?? task.estimated_hours);
  const [actual, setActual] = useState(defaultActual != null ? String(defaultActual) : '');

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !loading) onClose(); };
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose, loading]);

  const actualNum = !actual.trim() ? null : Number(actual.replace(',', '.'));
  const valid = actualNum != null && Number.isFinite(actualNum) && actualNum >= 0;

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !loading && onClose()} />
      <div className="relative w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center"><CheckCircle2 className="w-5 h-5 text-emerald-500" /></div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Перевод в «Выполнено»</h2>
              <p className="text-sm text-[var(--text-primary)]/50">Укажите фактические трудозатраты</p>
            </div>
          </div>
        </div>
        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-[var(--hover-2)] p-3 border border-[var(--border-color)]">
            <span className="text-xs font-mono text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">{task.number}</span>
            <p className="text-sm font-medium text-[var(--text-primary)] mt-1.5">{task.title}</p>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-3">
            <div className="text-xs text-[var(--text-primary)]/45 mb-1" title="Плановые трудозатраты">Трудозатраты (ч)</div>
            <div className="text-sm font-medium text-[var(--text-primary)]">{fmtHours(task.estimated_hours)}</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)]/70 mb-1.5">Факт (ч) <span className="text-red-400">*</span></label>
            <input inputMode="decimal" value={actual.replace('.', ',')} onChange={(e) => setActual(e.target.value)} className={INP} autoFocus placeholder="Введите фактические трудозатраты" />
            <p className="mt-1.5 text-xs text-[var(--text-primary)]/40">По умолчанию подставлены плановые трудозатраты.</p>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 px-5 py-3.5 border-t border-[var(--border-color)] bg-[var(--hover-1)]">
          <button onClick={onClose} disabled={loading} className="px-4 py-2 rounded-xl bg-[var(--hover-2)] text-[var(--text-primary)]/70 text-sm font-medium hover:bg-[var(--hover-3)] disabled:opacity-50">Отмена</button>
          <button onClick={() => valid && onOk(actualNum)} disabled={!valid || loading} className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-500 text-white text-sm font-medium disabled:opacity-40 hover:bg-emerald-500/90">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}Завершить
          </button>
        </div>
      </div>
    </div>
  );
}
