import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Search, X, Check, Users, Loader2 } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { type UsersMap } from '../model/types';
import { inputCls } from '../model/config';
import { EmptyState } from './EmptyState';
import { Avatar } from './Avatar';

/* ═══════════════════════════════════════════════════════════════
   ASSIGNEES MODAL
   ═══════════════════════════════════════════════════════════════ */
export function AssigneesModal({ open, users, selectedIds, currentUserId, saving, onSave, onClose }: {
  open: boolean; users: UsersMap; selectedIds: string[]; currentUserId?: string;
  saving: boolean; onSave: (ids: string[]) => Promise<void>; onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>(selectedIds);

  useEffect(() => {
    if (open) { setSelected(selectedIds); setSearch(''); }
  }, [open, selectedIds]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, saving, onClose]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(users)
      .filter(u => !q || u.full_name.toLowerCase().includes(q) || (u.email ?? '').toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.id === currentUserId) return -1;
        if (b.id === currentUserId) return 1;
        return a.full_name.localeCompare(b.full_name, 'ru');
      });
  }, [users, search, currentUserId]);

  const toggle = (id: string) => setSelected(prev =>
    prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id],
  );

  const changed = selected.length !== selectedIds.length ||
    selected.some(id => !selectedIds.includes(id));

  const submit = async () => {
    if (saving || !changed) return;
    try { await onSave(selected); onClose(); } catch { /* Ошибка в родителе */ }
  };

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={() => !saving && onClose()} />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        role="dialog" aria-modal="true" aria-label="Назначение исполнителей"
        className="relative w-full max-w-[560px] max-h-[85vh] flex flex-col rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[var(--border-color)]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center">
              <Users className="w-5 h-5 text-[var(--accent)]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">Исполнители этапа</h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">Выберите сотрудников для выполнения</p>
            </div>
          </div>
          <button onClick={onClose} disabled={saving} className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)] disabled:opacity-50">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-4 border-b border-[var(--border-color)]">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск по имени или email..." className={`${inputCls} pl-11`} />
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-[var(--text-muted)]">Найдено: {filtered.length}</span>
            <span className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
              Выбрано: {selected.length}
            </span>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          {!filtered.length ? (
            <EmptyState icon={Search} title="Сотрудники не найдены" description="Попробуйте изменить поисковый запрос" />
          ) : (
            <div className="space-y-1">
              {filtered.map(u => {
                const checked = selected.includes(u.id);
                return (
                  <button
                    key={u.id} onClick={() => toggle(u.id)} disabled={saving}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl border text-left transition-colors disabled:opacity-50 ${checked ? 'border-[var(--accent)]/30 bg-[var(--accent-soft)]' : 'border-transparent hover:bg-[var(--hover-2)]'
                      }`}
                  >
                    <Avatar name={u.full_name} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{u.full_name}</p>
                        {u.id === currentUserId && <span className="px-2 py-0.5 rounded-md bg-[var(--hover-3)] text-xs text-[var(--text-secondary)]">Вы</span>}
                      </div>
                      {u.email && <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">{u.email}</p>}
                    </div>
                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${checked ? 'bg-[var(--accent)] border-[var(--accent)]' : 'border-[var(--border-color)]'
                      }`}>
                      {checked && <Check className="w-3.5 h-3.5 text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[var(--border-color)]">
          <span className="text-sm text-[var(--text-muted)]">{selected.length} выбрано</span>
          <div className="flex items-center gap-2">
            <button onClick={onClose} disabled={saving} className="px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] text-sm text-[var(--text-secondary)] hover:bg-[var(--hover-3)]">
              Отмена
            </button>
            <ActionButton onClick={submit} disabled={saving || !changed} className="px-5 py-2.5 text-sm font-semibold">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {saving ? 'Сохранение...' : 'Сохранить'}
            </ActionButton>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
