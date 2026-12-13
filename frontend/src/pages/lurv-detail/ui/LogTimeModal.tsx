import { useState, useEffect, useMemo } from 'react';
import { Clock, Search, Loader2, X, Check, Building2, FolderOpen, Ticket as TicketIcon,
  ListTodo } from 'lucide-react';
import { type Task } from '../model/types';
import { dateISO } from '../lib/dates';
import { fmtRelative } from '../lib/helpers';
import { MOCK_TASKS } from '../model/config';

// ═══════════════════════════════════════════════════════════════════════════
// МОДАЛКА: Списать время на задачу (главная UX-точка)
// ═══════════════════════════════════════════════════════════════════════════
export function LogTimeModal({
  task, defaultDate, loading, onSubmit, onClose,
}: {
  task: Task | null;       // если null — выбор задачи
  defaultDate?: string;
  loading: boolean;
  onSubmit: (data: { task_id: string; ticket_id: string | null; hours_spent: string; entry_date: string; description: string }) => void;
  onClose: () => void;
}) {
  const [selectedTaskId, setSelectedTaskId] = useState(task?.id ?? '');
  const [hours, setHours] = useState('');
  const [entryDate, setEntryDate] = useState(defaultDate ?? dateISO(new Date()));
  const [description, setDescription] = useState('');
  const [taskSearch, setTaskSearch] = useState('');

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !loading) onClose(); };
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [onClose, loading]);

  const filteredTasks = useMemo(() => {
    if (!taskSearch) return MOCK_TASKS;
    const q = taskSearch.toLowerCase();
    return MOCK_TASKS.filter(t =>
      t.title.toLowerCase().includes(q) ||
      (t.ticket_title ?? '').toLowerCase().includes(q) ||
      String(t.ticket_number ?? '').includes(q)
    );
  }, [taskSearch]);

  const selectedTask = MOCK_TASKS.find(t => t.id === selectedTaskId);

  const handleSubmit = () => {
    if (!selectedTaskId || !hours || !entryDate || !description.trim()) return;
    const t = MOCK_TASKS.find(x => x.id === selectedTaskId);
    onSubmit({
      task_id: selectedTaskId,
      ticket_id: t?.ticket_id ?? null,
      hours_spent: hours,
      entry_date: entryDate,
      description: description.trim(),
    });
  };

  const isValid = selectedTaskId && hours && parseFloat(hours) > 0 && entryDate && description.trim();

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !loading && onClose()} />
      <div className="relative w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
        style={{ boxShadow: 'var(--shadow-lg)' }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center">
              <Clock className="w-4 h-4 text-[var(--accent)]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Списать время</h2>
              <p className="text-l text-[var(--text-primary)]/40 mt-0.5">Укажите, сколько времени потратили на задачу</p>
            </div>
          </div>
          <button onClick={onClose} disabled={loading}
            className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Выбор задачи */}
          {!task && !selectedTask && (
            <div>
              <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Задача *</label>
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-primary)]/40" />
                <input value={taskSearch} onChange={e => setTaskSearch(e.target.value)}
                  placeholder="Поиск по названию или номеру заявки..."
                  className="w-full pl-9 pr-3 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                             text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]/30" />
              </div>
              <div className="max-h-56 overflow-y-auto rounded-xl border border-[var(--border-color)] divide-y divide-[var(--border-color)]/40">
                {filteredTasks.map(t => (
                  <button key={t.id} onClick={() => setSelectedTaskId(t.id)}
                    className="w-full text-left p-3 hover:bg-[var(--hover-1)] transition-colors">
                    <p className="text-sm font-medium text-[var(--text-primary)]">{t.title}</p>
                    <div className="flex items-center gap-2 mt-1 text-l text-[var(--text-primary)]/50 flex-wrap">
                      {t.ticket_number && (
                        <span className="flex items-center gap-1">
                          <TicketIcon className="w-3 h-3" />#{t.ticket_number}
                        </span>
                      )}
                      {t.project_name && (
                        <span className="flex items-center gap-1">
                          <FolderOpen className="w-3 h-3" />{t.project_name}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Выбранная задача */}
          {selectedTask && (
            <div className="p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/20">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <ListTodo className="w-4 h-4 text-[var(--accent)]" />
                    <span className="text-l uppercase tracking-wider text-[var(--accent)] font-semibold">Задача</span>
                  </div>
                  <p className="text-base font-semibold text-[var(--text-primary)]">{selectedTask.title}</p>
                  <div className="flex items-center gap-3 mt-2 text-l text-[var(--text-primary)]/60 flex-wrap">
                    {selectedTask.ticket_number && (
                      <span className="flex items-center gap-1">
                        <TicketIcon className="w-3 h-3" />
                        #{selectedTask.ticket_number} {selectedTask.ticket_title}
                      </span>
                    )}
                    {selectedTask.project_name && (
                      <span className="flex items-center gap-1">
                        <FolderOpen className="w-3 h-3" />{selectedTask.project_name}
                      </span>
                    )}
                    {selectedTask.counterparty_name && (
                      <span className="flex items-center gap-1">
                        <Building2 className="w-3 h-3" />{selectedTask.counterparty_name}
                      </span>
                    )}
                  </div>
                </div>
                {!task && (
                  <button onClick={() => setSelectedTaskId('')}
                    className="p-1.5 rounded-lg hover:bg-[var(--hover-1)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)] flex-shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {selectedTaskId && (
            <>
              {/* Часы — большой ввод */}
              <div>
                <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Сколько часов потратили? *</label>
                <div className="flex items-center gap-3">
                  <input type="number" min={0.25} step={0.25} value={hours} onChange={e => setHours(e.target.value)}
                    placeholder="0.0"
                    className="flex-1 px-5 py-4 bg-[var(--hover-2)] border-2 border-[var(--border-color)] rounded-xl
                               text-[var(--text-primary)] text-3xl font-bold text-center
                               focus:outline-none focus:border-[var(--accent)]" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]/40">часов</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {['0.25', '0.5', '1', '2', '4', '6', '8'].map(h => (
                    <button key={h} onClick={() => setHours(h)}
                      className={`px-3 py-1.5 rounded-lg border text-l font-medium transition-colors ${hours === h
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'bg-[var(--hover-1)] hover:bg-[var(--hover-2)] border-[var(--border-color)] text-[var(--text-primary)]/70'
                        }`}>
                      {h} ч
                    </button>
                  ))}
                </div>
              </div>

              {/* Дата */}
              <div>
                <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Дата выполнения *</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {[0, 1, 2].map(off => {
                    const d = new Date(); d.setDate(d.getDate() - off);
                    const iso = dateISO(d);
                    return (
                      <button key={off} onClick={() => setEntryDate(iso)}
                        className={`px-3 py-1.5 rounded-lg border text-l font-medium transition-colors ${entryDate === iso
                            ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                            : 'bg-[var(--hover-1)] hover:bg-[var(--hover-2)] border-[var(--border-color)] text-[var(--text-primary)]/70'
                          }`}>
                        {fmtRelative(iso)}
                      </button>
                    );
                  })}
                </div>
                <input type="date" value={entryDate} onChange={e => setEntryDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                             text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]/30" />
              </div>

              {/* Описание */}
              <div>
                <label className="block text-sm text-[var(--text-primary)]/60 mb-2">Что было сделано? *</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3}
                  placeholder="Например: исправил баг с авторизацией, провёл код-ревью"
                  className="w-full px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                             text-[var(--text-primary)] text-sm placeholder-white/25 resize-none
                             focus:outline-none focus:border-[var(--accent)]/30" />
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--hover-1)]">
          <button onClick={onClose} disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[var(--hover-2)] text-[var(--text-primary)]/70 text-sm">
            Отмена
          </button>
          <button onClick={handleSubmit} disabled={loading || !isValid}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-medium
                       disabled:opacity-40 shadow-[var(--shadow-md)]">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Списать время
          </button>
        </div>
      </div>
    </div>
  );
}
