import { motion } from 'framer-motion';
import { type ViewType } from '../model/types';
import { VIEWS } from '../model/config';

/* ═══════════════════════════════════════════════════════════════
   VIEW NAVIGATION
   ═══════════════════════════════════════════════════════════════ */
export function ViewNavigation({ view, onChange }: {
  view: ViewType; onChange: (view: ViewType) => void;
}) {
  return (
    <div className="flex items-center gap-1 p-1 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] overflow-x-auto">
      {VIEWS.map(item => {
        const active = view === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id} onClick={() => onChange(item.id)}
            className={`relative flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${active ? 'text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-2)]'
              }`}
          >
            {active && <motion.div layoutId="stages-active-tab" className="absolute inset-0 rounded-lg bg-[var(--accent)]" transition={{ type: 'spring', stiffness: 350, damping: 30 }} />}
            <Icon className="relative w-4 h-4" />
            <span className="relative">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
