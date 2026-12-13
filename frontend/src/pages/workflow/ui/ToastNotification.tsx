import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { type ToastData } from '../model/types';

/* ═══════════════════════════════════════════════════════════════════
   TOAST
   ═══════════════════════════════════════════════════════════════════ */
export function ToastNotification({ data }: { data: ToastData }) {
    return (
        <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[200] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-[var(--shadow-lg)] px-5 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0"><Check className="w-4 h-4 text-emerald-400" /></div>
            <div>
                <p className="text-[14px] leading-5 font-semibold text-[var(--text-primary)]">{data.title}</p>
                {data.description && <p className="text-[12px] leading-4 text-[var(--text-primary)]/35">{data.description}</p>}
            </div>
        </motion.div>
    );
}
