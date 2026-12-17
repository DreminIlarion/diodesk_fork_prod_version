import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { type WfCondition } from '../model/types';
import { CONDITION_META } from '../model/config';

export function ConditionItem({ condition, onRemove }: { condition: WfCondition; onRemove: () => void }) {
    const m = CONDITION_META[condition.type];
    if (!m) return null;
    const Ic = m.icon;
    return (
        <motion.div layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="group flex items-center gap-3 p-3 rounded-xl bg-[var(--hover-1)] border border-[var(--border-color)]">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[var(--hover-2)]"><Ic className={`w-4 h-4 ${m.color}`} /></div>
            <span className="flex-1 text-[14px] leading-5 text-[var(--text-primary)]/70 truncate">{m.label}</span>
            <button onClick={onRemove} className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-500/10 text-[var(--text-primary)]/30 hover:text-red-400 transition-all"><X className="w-4 h-4" /></button>
        </motion.div>
    );
}
