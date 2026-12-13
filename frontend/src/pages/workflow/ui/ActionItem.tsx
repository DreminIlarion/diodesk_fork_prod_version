import { motion } from 'framer-motion';
import { Trash2, Edit3 } from 'lucide-react';
import { type WfAction } from '../model/types';
import { ACTION_META } from '../model/config';

/* ═══════════════════════════════════════════════════════════════════
   ACTION & CONDITION ITEMS
   ═══════════════════════════════════════════════════════════════════ */
export function ActionItem({ action, onToggle, onRemove, onEdit }: {
    action: WfAction; onToggle: () => void; onRemove: () => void; onEdit: () => void;
}) {
    const m = ACTION_META[action.type];
    if (!m) return null;
    const Ic = m.icon;
    return (
        <motion.div layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            className={['group flex items-start gap-3 p-3.5 rounded-xl border transition-all',
                action.enabled ? 'bg-[var(--hover-1)] border-[var(--border-color)]' : 'bg-[var(--hover-2)]/50 border-[var(--border-color)]/50 opacity-50',
            ].join(' ')}>
            <button onClick={onToggle}
                className={`mt-0.5 w-9 h-5 rounded-full shrink-0 relative transition-colors ${action.enabled ? 'bg-[var(--accent)]' : 'bg-[var(--hover-3)]'}`}>
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${action.enabled ? 'left-4' : 'left-0.5'}`} />
            </button>
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${action.enabled ? 'bg-[var(--accent)]/10' : 'bg-[var(--hover-2)]'}`}>
                <Ic className={`w-4.5 h-4.5 ${action.enabled ? m.color : 'text-[var(--text-primary)]/30'}`} />
            </div>
            <div className="flex-1 min-w-0">
                <p className={`text-[14px] leading-5 font-medium ${action.enabled ? 'text-[var(--text-primary)]' : 'text-[var(--text-primary)]/40'}`}>{m.label}</p>
                {Object.entries(action.params).slice(0, 2).map(([k, v]) => (
                    <p key={k} className="text-[12px] leading-4 text-[var(--text-primary)]/30 truncate">{k}: <span className="text-[var(--text-primary)]/50">{v}</span></p>
                ))}
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-[var(--hover-3)] text-[var(--text-primary)]/30 hover:text-[var(--text-primary)]/60"><Edit3 className="w-4 h-4" /></button>
                <button onClick={onRemove} className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--text-primary)]/30 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
            </div>
        </motion.div>
    );
}
