import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Check, Save, Trash2, ChevronDown } from 'lucide-react';
import { type WfStatusNode, type NodeCategory } from '../model/types';
import { CATEGORY_META, CATEGORY_LABELS } from '../model/config';
import { NodeIcon } from './NodeIcon';
import { DeleteConfirm } from './DeleteConfirm';

/* ═══════════════════════════════════════════════════════════════════
   NODE DETAIL PANEL
   ═══════════════════════════════════════════════════════════════════ */
export function NodeDetailPanel({ node, onClose, onUpdate, onDelete }: {
    node: WfStatusNode; onClose: () => void; onUpdate: (n: WfStatusNode) => void; onDelete: () => void;
}) {
    const [label, setLabel] = useState(node.label);
    const [desc, setDesc] = useState(node.description ?? '');
    const [category, setCategory] = useState(node.category);
    const [showCatMenu, setShowCatMenu] = useState(false);
    const [showDel, setShowDel] = useState(false);

    useEffect(() => { setLabel(node.label); setDesc(node.description ?? ''); setCategory(node.category); setShowDel(false); }, [node.id]);

    const cat = CATEGORY_META[category];
    const handleSave = () => onUpdate({ ...node, label: label.trim() || node.label, description: desc.trim(), category });

    return (
        <motion.div initial={{ x: '100%', opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="w-[380px] shrink-0 h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] flex flex-col"
            onClick={(e) => e.stopPropagation()}>

            <div className="px-5 py-4 border-b border-[var(--border-color)] shrink-0">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${cat.bg}`}>
                            <NodeIcon iconKey={node.iconKey} className={`w-4.5 h-4.5 ${cat.text}`} />
                        </div>
                        <div>
                            <h3 className="text-[16px] font-bold text-[var(--text-primary)] leading-5">Настройка статуса</h3>
                            <p className="text-[12px] leading-4 text-[var(--text-primary)]/35 mt-0.5">ID: {node.id}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                </div>
                <div className="h-1.5 rounded-full w-full" style={{ backgroundColor: node.color }} />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5 scrollbar-thin scrollbar-thumb-[var(--hover-3)]">
                <div>
                    <label className="block text-[14px] font-medium text-[var(--text-primary)]/55 mb-1.5">Название</label>
                    <input value={label} onChange={(e) => setLabel(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-[14px] leading-5 placeholder-[var(--text-primary)]/25 focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all" />
                </div>
                <div>
                    <label className="block text-[14px] font-medium text-[var(--text-primary)]/55 mb-1.5">Описание</label>
                    <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} placeholder="Описание..."
                        className="w-full px-3.5 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-[14px] leading-5 placeholder-[var(--text-primary)]/25 focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all resize-none" />
                </div>

                <div>
                    <label className="block text-[14px] font-medium text-[var(--text-primary)]/55 mb-1.5">Категория</label>
                    <div className="relative">
                        <button onClick={() => setShowCatMenu((v) => !v)}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[14px] text-left hover:bg-[var(--hover-3)] transition-colors">
                            <span className={`w-2.5 h-2.5 rounded-full ${cat.dot}`} />
                            <span className="flex-1 text-[var(--text-primary)]">{CATEGORY_LABELS[category]}</span>
                            <ChevronDown className="w-4.5 h-4.5 text-[var(--text-primary)]/30" />
                        </button>
                        {showCatMenu && (<>
                            <div className="fixed inset-0 z-10" onClick={() => setShowCatMenu(false)} />
                            <div className="absolute left-0 right-0 top-full mt-1.5 z-20 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-[var(--shadow-lg)] overflow-hidden">
                                <div className="p-1">
                                    {(Object.entries(CATEGORY_LABELS) as [NodeCategory, string][]).map(([key, lbl]) => {
                                        const cm = CATEGORY_META[key];
                                        return (
                                            <button key={key} onClick={() => { setCategory(key); setShowCatMenu(false); }}
                                                className={['w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-[14px] transition-colors',
                                                    category === key ? 'bg-[var(--accent)]/10 text-[var(--text-primary)]' : 'text-[var(--text-primary)]/55 hover:bg-[var(--hover-2)]',
                                                ].join(' ')}>
                                                <span className={`w-2.5 h-2.5 rounded-full ${cm.dot}`} />{lbl}
                                                {category === key && <Check className="w-4 h-4 text-[var(--accent)] ml-auto" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </>)}
                    </div>
                </div>

                <div className="space-y-2.5">
                    {([
                        { key: 'isInitial' as const, label: 'Начальный статус', hint: 'Задачи создаются в этом статусе' },
                        { key: 'isTerminal' as const, label: 'Конечный статус', hint: 'Из него нет переходов' },
                    ]).map(({ key, label: fl, hint }) => (
                        <label key={key} className="flex items-center gap-3 p-3.5 rounded-xl bg-[var(--hover-1)] border border-[var(--border-color)] cursor-pointer hover:bg-[var(--hover-2)] transition-colors">
                            <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${node[key] ? 'bg-emerald-500 border-emerald-600' : 'border-[var(--border-color)]'}`}>
                                {node[key] && <Check className="w-3.5 h-3.5 text-white" />}
                            </div>
                            <div>
                                <p className="text-[14px] leading-5 font-medium text-[var(--text-primary)]">{fl}</p>
                                <p className="text-[12px] leading-4 text-[var(--text-primary)]/35">{hint}</p>
                            </div>
                            <input type="checkbox" checked={node[key] ?? false} onChange={(e) => onUpdate({ ...node, [key]: e.target.checked })} className="sr-only" />
                        </label>
                    ))}
                </div>

                <div className="pt-3 border-t border-[var(--border-color)]">
                    {!showDel ? (
                        <button onClick={() => setShowDel(true)} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/20 text-red-400 text-[14px] font-medium hover:bg-red-500/10 transition-colors">
                            <Trash2 className="w-4 h-4" /> Удалить статус
                        </button>
                    ) : (
                        <DeleteConfirm label={`Удалить «${node.label}»?`} description="Все связанные переходы удалятся." onCancel={() => setShowDel(false)} onConfirm={onDelete} />
                    )}
                </div>
            </div>

            <div className="px-5 py-4 border-t border-[var(--border-color)] shrink-0">
                <button onClick={handleSave} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-light)] text-white text-[14px] font-medium transition-colors shadow-[var(--shadow-md)]">
                    <Save className="w-4.5 h-4.5" /> Сохранить
                </button>
            </div>
        </motion.div>
    );
}
