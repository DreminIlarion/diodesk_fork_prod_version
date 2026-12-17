import { motion } from 'framer-motion';
import { Plus, Circle, Lock } from 'lucide-react';
import { type WfStatusNode } from '../model/types';
import { CATEGORY_META, ICON_MAP, NODE_W, NODE_H, CATEGORY_LABELS } from '../model/config';

/* ═══════════════════════════════════════════════════════════════════
   NODE CARD
   ═══════════════════════════════════════════════════════════════════ */
export function WfNodeCard({
    node, isSelected, isConnecting, isConnectTarget, hoverTarget,
    onMouseDown, onClick, onConnectHandleDown,
}: {
    node: WfStatusNode;
    isSelected: boolean;
    isConnecting: boolean;
    isConnectTarget: boolean;
    hoverTarget: boolean;
    onMouseDown: (e: React.MouseEvent) => void;
    onClick: () => void;
    onConnectHandleDown: (e: React.MouseEvent) => void;
}) {
    const cat = CATEGORY_META[node.category];
    const Icon = ICON_MAP[node.iconKey] ?? Circle;

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onMouseDown={onMouseDown}
            onClick={onClick}
            className={[
                'absolute select-none cursor-grab active:cursor-grabbing',
                'bg-[var(--bg-card)] border-2 rounded-2xl overflow-visible',
                'transition-all duration-150',
                isSelected
                    ? 'border-[var(--accent)] shadow-[0_0_0_3px_var(--accent-ring)]'
                    : hoverTarget
                        ? 'border-emerald-400 shadow-[0_0_0_3px_rgba(16,185,129,.2)] scale-[1.02]'
                        : isConnectTarget
                            ? 'border-emerald-500/40 shadow-[0_0_0_2px_rgba(16,185,129,.1)]'
                            : `${cat.border} hover:shadow-lg`,
                isConnecting ? 'ring-2 ring-[var(--accent)]/30' : '',
            ].join(' ')}
            style={{ left: node.x, top: node.y, width: NODE_W, height: NODE_H, zIndex: isSelected ? 20 : hoverTarget ? 15 : 10 }}
        >
            {hoverTarget && (
                <div className="absolute -top-9 left-1/2 -translate-x-1/2 z-30 pointer-events-none whitespace-nowrap">
                    <span className="text-[12px] font-semibold text-emerald-400 bg-[var(--bg-card)] border border-emerald-500/30 px-3 py-1 rounded-lg shadow-lg">
                        Отпустите для связи
                    </span>
                </div>
            )}

            <div className="h-1 w-full rounded-t-2xl" style={{ backgroundColor: node.color }} />
            <div className="px-4 py-3 flex items-center gap-3 h-[calc(100%-4px)]">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cat.bg}`}>
                    <Icon className={`w-5 h-5 ${cat.text}`} />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                        {node.isInitial && <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />}
                        <span className="text-[14px] font-semibold text-[var(--text-primary)] truncate leading-5">{node.label}</span>
                        {node.isTerminal && <Lock className="w-3.5 h-3.5 text-[var(--text-primary)]/25 shrink-0" />}
                    </div>
                    <span className={`text-[12px] leading-4 ${cat.text}`}>{CATEGORY_LABELS[node.category]}</span>
                </div>

                <div
                    onMouseDown={onConnectHandleDown}
                    className={[
                        'w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-crosshair',
                        isConnecting
                            ? 'border-[var(--accent)] bg-[var(--accent)]/20 scale-110'
                            : 'border-[var(--border-color)] hover:border-[var(--accent)] hover:bg-[var(--accent)]/10',
                    ].join(' ')}
                    title="Зажмите и перетащите на другой статус"
                >
                    <Plus className="w-3.5 h-3.5 text-[var(--text-primary)]/40" />
                </div>
            </div>
        </motion.div>
    );
}
