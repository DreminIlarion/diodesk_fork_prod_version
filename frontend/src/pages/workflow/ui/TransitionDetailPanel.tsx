import { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Save, ArrowRight, Zap, Shield, Unlink } from 'lucide-react';
import { type WfTransition, type WfStatusNode, type ActionType, type WfAction,
  type WfCondition, type AddMenuItem } from '../model/types';
import { CATEGORY_META, ACTION_META, CONDITION_META } from '../model/config';
import { uid } from '../lib/helpers';
import { AddMenu } from './AddMenu';
import { ConditionItem } from './ConditionItem';
import { ActionItem } from './ActionItem';
import { DeleteConfirm } from './DeleteConfirm';

/* ═══════════════════════════════════════════════════════════════════
   TRANSITION DETAIL PANEL
   ═══════════════════════════════════════════════════════════════════ */
export function TransitionDetailPanel({ transition, fromNode, toNode, onClose, onUpdate, onDelete }: {
    transition: WfTransition; fromNode: WfStatusNode; toNode: WfStatusNode;
    onClose: () => void; onUpdate: (t: WfTransition) => void; onDelete: () => void;
}) {
    const [label, setLabel] = useState(transition.label ?? '');
    const [showAddAction, setShowAddAction] = useState(false);
    const [showAddCond, setShowAddCond] = useState(false);
    const [showDel, setShowDel] = useState(false);

    useEffect(() => { setLabel(transition.label ?? ''); setShowDel(false); }, [transition.id]);

    const fromCat = CATEGORY_META[fromNode.category];
    const toCat = CATEGORY_META[toNode.category];

    const addAction = useCallback((type: string) => {
        const m = ACTION_META[type as ActionType];
        const a: WfAction = { id: uid(), type: type as ActionType, label: m?.label ?? type, enabled: true, params: {}, order: transition.actions.length };
        onUpdate({ ...transition, actions: [...transition.actions, a] });
    }, [transition, onUpdate]);

    const addCondition = useCallback((type: string) => {
        const c: WfCondition = { id: uid(), type: type as WfCondition['type'], params: {} };
        onUpdate({ ...transition, conditions: [...transition.conditions, c] });
    }, [transition, onUpdate]);

    const toggleAction = useCallback((id: string) => {
        onUpdate({ ...transition, actions: transition.actions.map((a) => a.id === id ? { ...a, enabled: !a.enabled } : a) });
    }, [transition, onUpdate]);

    const removeAction = useCallback((id: string) => {
        onUpdate({ ...transition, actions: transition.actions.filter((a) => a.id !== id) });
    }, [transition, onUpdate]);

    const removeCondition = useCallback((id: string) => {
        onUpdate({ ...transition, conditions: transition.conditions.filter((c) => c.id !== id) });
    }, [transition, onUpdate]);

    const handleSave = () => onUpdate({ ...transition, label: label.trim() });

    const actionItems = useMemo<AddMenuItem[]>(() => Object.entries(ACTION_META).map(([t, m]) => ({ type: t, label: m.label, icon: m.icon, color: m.color })), []);
    const condItems = useMemo<AddMenuItem[]>(() => Object.entries(CONDITION_META).map(([t, m]) => ({ type: t, label: m.label, icon: m.icon, color: m.color })), []);

    return (
        <motion.div initial={{ x: '100%', opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="w-[420px] shrink-0 h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] flex flex-col"
            onClick={(e) => e.stopPropagation()}>

            <div className="px-5 py-4 border-b border-[var(--border-color)] shrink-0">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/15 flex items-center justify-center"><ArrowRight className="w-4.5 h-4.5 text-[var(--accent)]" /></div>
                        <div>
                            <h3 className="text-[16px] font-bold text-[var(--text-primary)] leading-5">Настройка перехода</h3>
                            <p className="text-[12px] leading-4 text-[var(--text-primary)]/35 mt-0.5">ID: {transition.id}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                </div>
                <div className="flex items-center gap-2">
                    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ${fromCat.chip}`}>
                        <span className={`w-2 h-2 rounded-full ${fromCat.dot}`} /><span className="text-[12px] font-medium">{fromNode.label}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--text-primary)]/20 shrink-0" />
                    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ${toCat.chip}`}>
                        <span className={`w-2 h-2 rounded-full ${toCat.dot}`} /><span className="text-[12px] font-medium">{toNode.label}</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5 scrollbar-thin scrollbar-thumb-[var(--hover-3)]">
                <div>
                    <label className="block text-[14px] font-medium text-[var(--text-primary)]/55 mb-1.5">Название</label>
                    <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Например: «Взять в работу»"
                        className="w-full px-3.5 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-[14px] leading-5 placeholder-[var(--text-primary)]/25 focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all" />
                </div>

                <section>
                    <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2">
                            <Shield className="w-4.5 h-4.5 text-[var(--text-primary)]/35" />
                            <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">Условия</h4>
                            {transition.conditions.length > 0 && <span className="px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--hover-2)] text-[var(--text-primary)]/45">{transition.conditions.length}</span>}
                        </div>
                        <div className="relative">
                            <button onClick={() => setShowAddCond((v) => !v)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors"><Plus className="w-3.5 h-3.5" /> Добавить</button>
                            <AnimatePresence>{showAddCond && <div className="absolute right-0 top-full mt-1 z-30 w-60"><AddMenu items={condItems} onSelect={addCondition} onClose={() => setShowAddCond(false)} /></div>}</AnimatePresence>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <AnimatePresence mode="popLayout">
                            {transition.conditions.length === 0 ? (
                                <div className="py-5 text-center border-2 border-dashed border-[var(--border-color)] rounded-xl"><p className="text-[12px] text-[var(--text-primary)]/25">Без ограничений</p></div>
                            ) : transition.conditions.map((c) => <ConditionItem key={c.id} condition={c} onRemove={() => removeCondition(c.id)} />)}
                        </AnimatePresence>
                    </div>
                </section>

                <section>
                    <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2">
                            <Zap className="w-4.5 h-4.5 text-[var(--text-primary)]/35" />
                            <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">Действия</h4>
                            {transition.actions.length > 0 && <span className="px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--hover-2)] text-[var(--text-primary)]/45">{transition.actions.length}</span>}
                        </div>
                        <div className="relative">
                            <button onClick={() => setShowAddAction((v) => !v)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors"><Plus className="w-3.5 h-3.5" /> Добавить</button>
                            <AnimatePresence>{showAddAction && <div className="absolute right-0 top-full mt-1 z-30 w-68"><AddMenu items={actionItems} onSelect={addAction} onClose={() => setShowAddAction(false)} /></div>}</AnimatePresence>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <AnimatePresence mode="popLayout">
                            {transition.actions.length === 0 ? (
                                <div className="py-6 text-center border-2 border-dashed border-[var(--border-color)] rounded-xl">
                                    <Zap className="w-5 h-5 text-[var(--text-primary)]/10 mx-auto mb-1.5" /><p className="text-[12px] text-[var(--text-primary)]/25">Нет действий</p>
                                </div>
                            ) : transition.actions.map((a) => <ActionItem key={a.id} action={a} onToggle={() => toggleAction(a.id)} onRemove={() => removeAction(a.id)} onEdit={() => { }} />)}
                        </AnimatePresence>
                    </div>
                </section>

                <div className="pt-3 border-t border-[var(--border-color)]">
                    {!showDel ? (
                        <button onClick={() => setShowDel(true)} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/20 text-red-400 text-[14px] font-medium hover:bg-red-500/10 transition-colors">
                            <Unlink className="w-4 h-4" /> Удалить переход
                        </button>
                    ) : (
                        <DeleteConfirm label="Удалить переход?" description={`«${fromNode.label}» → «${toNode.label}»`} onCancel={() => setShowDel(false)} onConfirm={onDelete} />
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
