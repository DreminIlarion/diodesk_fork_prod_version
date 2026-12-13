import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { type Toast } from '../model/types';

/* ═══════════════════════════════════════════════════════════════
   TOASTS
   ═══════════════════════════════════════════════════════════════ */
export function Toasts({ items, onClose }: { items: Toast[]; onClose: (id: number) => void }) {
  return createPortal(
    <div className="fixed top-5 right-5 z-[500] flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-40px)]">
      <AnimatePresence>
        {items.map(item => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }}
            className="pointer-events-auto flex items-center gap-3 min-w-[280px] max-w-[380px] px-4 py-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]"
            style={{ boxShadow: 'var(--shadow-lg)' }}
          >
            {item.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" /> :
              item.type === 'error' ? <AlertTriangle className="w-5 h-5 text-[var(--accent)] shrink-0" /> :
                <Info className="w-5 h-5 text-blue-400 shrink-0" />}
            <span className="flex-1 text-sm text-[var(--text-primary)]">{item.message}</span>
            <button onClick={() => onClose(item.id)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
