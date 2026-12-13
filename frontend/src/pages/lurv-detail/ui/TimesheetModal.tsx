import { useState, useEffect } from 'react';
import { Plus, FileText, Loader2, X } from 'lucide-react';
import { dateISO } from '../lib/dates';
import { MOCK_COUNTERPARTIES, MOCK_PROJECTS } from '../model/config';

// ═══════════════════════════════════════════════════════════════════════════
// МОДАЛКА: Создание ЛУРВ
// ═══════════════════════════════════════════════════════════════════════════
export function TimesheetModal({
  loading, onSubmit, onClose, freeHours,
}: {
  loading: boolean; freeHours: number;
  onSubmit: (data: { period_start: string; period_end: string; name: string; counterparty_id?: string; project_id?: string; auto_add_worklogs: boolean }) => void;
  onClose: () => void;
}) {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const [periodStart, setPeriodStart] = useState(dateISO(firstDay));
  const [periodEnd, setPeriodEnd] = useState(dateISO(lastDay));
  const [name, setName] = useState('');
  const [counterpartyId, setCounterpartyId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [autoAdd, setAutoAdd] = useState(true);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !loading) onClose(); };
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose, loading]);

  useEffect(() => {
    if (periodStart && periodEnd) {
      const startD = new Date(periodStart);
      const monthName = startD.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
      const cpName = counterpartyId ? MOCK_COUNTERPARTIES.find(c => c.id === counterpartyId)?.name : '';
      const suffix = cpName ? ` — ${cpName}` : '';
      setName(`ЛУРВ за ${monthName}${suffix}`);
    }
  }, [periodStart, periodEnd, counterpartyId]);

  const setPreset = (preset: 'this_week' | 'last_week' | 'this_month' | 'last_month') => {
    const now = new Date();
    let start: Date, end: Date;
    switch (preset) {
      case 'this_week': {
        const dow = now.getDay() === 0 ? 6 : now.getDay() - 1;
        start = new Date(now); start.setDate(now.getDate() - dow);
        end = new Date(start); end.setDate(start.getDate() + 6);
        break;
      }
      case 'last_week': {
        const dow = now.getDay() === 0 ? 6 : now.getDay() - 1;
        end = new Date(now); end.setDate(now.getDate() - dow - 1);
        start = new Date(end); start.setDate(end.getDate() - 6);
        break;
      }
      case 'this_month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
      case 'last_month':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        end = new Date(now.getFullYear(), now.getMonth(), 0);
        break;
    }
    setPeriodStart(dateISO(start));
    setPeriodEnd(dateISO(end));
  };

  const handleSubmit = () => {
    if (!periodStart || !periodEnd || !name.trim()) return;
    onSubmit({
      period_start: periodStart, period_end: periodEnd, name: name.trim(),
      counterparty_id: counterpartyId || undefined,
      project_id: projectId || undefined,
      auto_add_worklogs: autoAdd,
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !loading && onClose()} />
      <div className="relative w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
        style={{ boxShadow: 'var(--shadow-lg)' }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center">
              <FileText className="w-4 h-4 text-[var(--accent)]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Создать ЛУРВ</h2>
              <p className="text-l text-[var(--text-primary)]/40 mt-0.5">Лист учёта рабочего времени для согласования</p>
            </div>
          </div>
          <button onClick={onClose} disabled={loading}
            className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Период</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {[
                { value: 'this_week', label: 'Эта неделя' },
                { value: 'last_week', label: 'Прошлая неделя' },
                { value: 'this_month', label: 'Этот месяц' },
                { value: 'last_month', label: 'Прошлый месяц' },
              ].map(p => (
                <button key={p.value} onClick={() => setPreset(p.value as any)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--hover-1)] hover:bg-[var(--hover-2)] border border-[var(--border-color)]
                             text-[var(--text-primary)]/70 text-l font-medium transition-colors">
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)}
                className="w-full px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                           text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]/30" />
              <input type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)}
                className="w-full px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                           text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]/30" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Контрагент</label>
              <select value={counterpartyId} onChange={e => setCounterpartyId(e.target.value)}
                className="w-full px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                           text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]/30">
                <option value="">— Все —</option>
                {MOCK_COUNTERPARTIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Проект</label>
              <select value={projectId} onChange={e => setProjectId(e.target.value)}
                className="w-full px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                           text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]/30">
                <option value="">— Все —</option>
                {MOCK_PROJECTS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Наименование *</label>
            <input value={name} onChange={e => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                         text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]/30" />
          </div>

          <label className="flex items-start gap-3 p-3 bg-[var(--accent-soft)] border border-[var(--accent)]/20 rounded-xl cursor-pointer">
            <input type="checkbox" checked={autoAdd} onChange={e => setAutoAdd(e.target.checked)}
              className="mt-0.5 accent-[var(--accent)]" />
            <div className="flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Автоматически собрать списанное время за период
              </p>
              <p className="text-l text-[var(--text-primary)]/50 mt-0.5">
                Все ваши свободные записи времени попадут в этот ЛУРВ
                {freeHours > 0 && (
                  <span className="text-[var(--accent)] font-semibold ml-1">
                    (~ {freeHours.toFixed(1)} ч доступно)
                  </span>
                )}
              </p>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--hover-1)]">
          <button onClick={onClose} disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[var(--hover-2)] text-[var(--text-primary)]/70 text-sm">
            Отмена
          </button>
          <button onClick={handleSubmit} disabled={loading || !periodStart || !periodEnd || !name.trim()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-medium
                       disabled:opacity-40 shadow-[var(--shadow-md)]">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Создать ЛУРВ
          </button>
        </div>
      </div>
    </div>
  );
}
