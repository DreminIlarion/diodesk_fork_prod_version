import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { type AddMenuItem } from '../model/types';

export function AddMenu({ items, onSelect, onClose }: { items: AddMenuItem[]; onSelect: (t: string) => void; onClose: () => void }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
        document.addEventListener('mousedown', h);
        return () => document.removeEventListener('mousedown', h);
    }, [onClose]);
    return (
        <motion.div ref={ref} initial={{ opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-[var(--shadow-lg)] overflow-hidden">
            <div className="p-1.5 max-h-[280px] overflow-y-auto scrollbar-thin scrollbar-thumb-[var(--hover-3)]">
                {items.map((item) => {
                    const Ic = item.icon; return (
                        <button key={item.type} onClick={() => { onSelect(item.type); onClose(); }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-[14px] leading-5 text-[var(--text-primary)]/70 hover:bg-[var(--hover-2)] transition-colors text-left">
                            <Ic className={`w-4.5 h-4.5 ${item.color} shrink-0`} /><span>{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </motion.div>
    );
}
