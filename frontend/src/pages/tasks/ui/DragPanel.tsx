import { useState } from 'react';
import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { TaskStatus } from '@/entities/types';
import { TRANSITIONS, ST_LABEL, CM } from '../model/config';

/* ───────────────── drag panel ───────────────── */
export function DragPanel({
  task,
  onDrop,
}: {
  task: {
    id: string;
    from: TaskStatus;
    title: string;
    number: string;
  } | null;
  onDrop: (e: React.DragEvent, to: TaskStatus) => void;
}) {
  const [hov, setHov] = useState<TaskStatus | null>(null);

  if (!task) return null;

  const available = TRANSITIONS[task.from];

  return createPortal(
    <motion.div
      initial={{ x: 50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 50, opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="fixed right-4 top-1/2 -translate-y-1/2 z-[100] pointer-events-none"
    >
      <div className="w-[310px] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden pointer-events-auto">
        <div className="px-4 py-4 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
          <p className="text-[10px]  tracking-widest text-[var(--text-primary)]/40  mb-2">
            Вы переносите
          </p>

          <div className="flex items-start gap-2.5">

            <div className="min-w-0">
              <div className="text-xs font-mono font-bold text-[var(--accent)]">
                # <span className="text-xs font-mono  text-[var(--text-primary)]" >{task.number} </span>
              </div>

              <div className="text-sm  text-[var(--text-primary)] leading-snug mt-1 line-clamp-3">
                {task.title}
              </div>

              <div className="text-[11px] text-[var(--text-primary)]/40 mt-2">
                Сейчас: {ST_LABEL[task.from]}
              </div>
            </div>
          </div>
        </div>

        <div className="px-3 pt-3 pb-1">
          <div className="text-[10px] uppercase tracking-widest text-[var(--text-primary)]/30 font-semibold">
            Переместить в
          </div>
        </div>

        <div className="p-2 space-y-1 max-h-[60vh] overflow-y-auto">
          {available.map((s) => {
            const c = CM[s];
            const I = c.icon;
            const active = hov === s;

            return (
              <div
                key={s}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  setHov(s);
                }}
                onDragLeave={() => setHov(null)}
                onDrop={(e) => {
                  setHov(null);
                  onDrop(e, s);
                }}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-all ${active
                  ? `${c.brd} bg-[var(--accent)]/10 scale-[1.015] shadow-sm`
                  : 'border-transparent hover:bg-[var(--hover-2)]'
                  }`}
              >
                <div className={`w-1 h-6 rounded-full ${c.dot}`} />
                <I className={`w-4 h-4 ${c.tc}`} />

                <span
                  className={`text-sm font-medium flex-1 ${active
                    ? c.tc
                    : 'text-[var(--text-primary)]/70'
                    }`}
                >
                  {ST_LABEL[s]}
                </span>

                {active && (
                  <Check className={`w-4 h-4 ${c.tc}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}
