import { useState, useEffect } from 'react';
import { Plus, X, Layers, Ticket, Workflow } from 'lucide-react';
import { type WorkflowData, type WfEntityKind } from '../model/types';
import { uid } from '../lib/helpers';

/* ═══════════════════════════════════════════════════════════════════
   CREATE MODAL
   ═══════════════════════════════════════════════════════════════════ */
export function CreateWorkflowModal({ onClose, onCreate }: { onClose: () => void; onCreate: (wf: Partial<WorkflowData>) => void }) {
    const [name, setName] = useState('');
    const [kind, setKind] = useState<WfEntityKind>('task');
    const [desc, setDesc] = useState('');

    useEffect(() => {
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', h);
        return () => document.removeEventListener('keydown', h);
    }, [onClose]);

    const handleSubmit = () => {
        if (!name.trim()) return;
        onCreate({
            name: name.trim(), entityKind: kind, description: desc.trim() || undefined,
            nodes: [
                { id: uid(), label: 'Новый', category: 'open', color: '#3b82f6', iconKey: 'circle', x: 80, y: 80, isInitial: true },
                { id: uid(), label: 'Выполнено', category: 'done', color: '#10b981', iconKey: 'check', x: 380, y: 80, isTerminal: true },
            ],
            transitions: [],
        });
    };

    const opts: { value: WfEntityKind; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
        { value: 'task', label: 'Задачи', icon: Layers, desc: 'Для задач сотрудников' },
        { value: 'ticket', label: 'Заявки', icon: Ticket, desc: 'Для обращений клиентов' },
    ];

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden mx-4"
                style={{ boxShadow: 'var(--shadow-lg)' }} onClick={(e) => e.stopPropagation()}>

                <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[var(--accent)]/15 flex items-center justify-center"><Workflow className="w-5.5 h-5.5 text-[var(--accent)]" /></div>
                        <div>
                            <h2 className="text-[18px] font-bold text-[var(--text-primary)] leading-6">Новый процесс</h2>
                            <p className="text-[14px] text-[var(--text-primary)]/40 mt-0.5">Создайте workflow с нуля</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                </div>

                <div className="p-6 space-y-5">
                    <div>
                        <label className="block text-[14px] font-medium text-[var(--text-primary)]/65 mb-2">Название <span className="text-[var(--accent)]">*</span></label>
                        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Жизненный цикл задачи" autoFocus
                            className="w-full px-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-[15px] leading-5 placeholder-[var(--text-primary)]/25 focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all" />
                    </div>
                    <div>
                        <label className="block text-[14px] font-medium text-[var(--text-primary)]/65 mb-2">Описание</label>
                        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Описание рабочего процесса..." rows={3}
                            className="w-full px-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-[15px] leading-5 placeholder-[var(--text-primary)]/25 focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all resize-none" />
                    </div>
                    <div>
                        <label className="block text-[14px] font-medium text-[var(--text-primary)]/65 mb-2">Тип сущности</label>
                        <div className="grid grid-cols-2 gap-3">
                            {opts.map((o) => {
                                const Ic = o.icon; return (
                                    <button key={o.value} onClick={() => setKind(o.value)}
                                        className={['flex items-center gap-3 px-4 py-3.5 rounded-xl text-left transition-all border',
                                            kind === o.value ? 'bg-[var(--accent)]/10 border-[var(--accent)]/30 text-[var(--text-primary)]' : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-primary)]/55 hover:bg-[var(--hover-2)]',
                                        ].join(' ')}>
                                        <Ic className={`w-5 h-5 shrink-0 ${kind === o.value ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]/30'}`} />
                                        <div><p className="text-[14px] font-medium">{o.label}</p><p className="text-[12px] text-[var(--text-primary)]/35">{o.desc}</p></div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--hover-1)]">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/65 text-[14px]">Отмена</button>
                    <button onClick={handleSubmit} disabled={!name.trim()} className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-light)] text-white text-[14px] font-medium disabled:opacity-40 shadow-[var(--shadow-md)]">
                        <Plus className="w-4.5 h-4.5" /> Создать
                    </button>
                </div>
            </div>
        </div>
    );
}
