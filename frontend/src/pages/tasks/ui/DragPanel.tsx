import { useState } from 'react';
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { TaskStatus } from '@/entities/types';
import { moveRoute } from '../model/moveRoute';
import { COL_ORDER, ST_LABEL, CM } from '../model/config';

/* ───────────────── drag panel ───────────────── */
export function DragPanel({
  task, visible,
  onDrop,
}: {
  visible: TaskStatus[];
  task: {
    id: string;
    from: TaskStatus;
    title: string;
    number: string;
  } | null;
  onDrop: (e: React.DragEvent, to: TaskStatus) => void;
}) {
  const reduced = useReducedMotion();
  const [hov, setHov] = useState<TaskStatus | null>(null);

  if (!task) return null;

  const available = COL_ORDER.filter(to => visible.includes(to) && moveRoute(task.from,to,visible));
  const selected = hov && moveRoute(task.from,hov,visible);
  if (!available.length) return (
    <div className="kc-dropbar">Нет доступных видимых колонок. Выберите скрытый статус в меню задачи.</div>
  );

  return (
    <motion.div className="kc-dropbar"
      initial={{ y: 5, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      transition={{ duration: reduced ? 0 : 0.14 }}>
      <p className="mb-2 truncate px-1 text-sm">
        <strong>{selected ? [task.from,...selected].map(s => ST_LABEL[s]).join(' → ') : 'Переместить в'}</strong>
        <span className="ml-3 text-[var(--text-secondary)]">#{task.number} · {task.title}</span>
      </p>
      <div>
        {available.map(status => (
          <section key={status} data-active={hov === status}
            onDragOver={event => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              setHov(status);
            }}
            onDragLeave={() => setHov(null)}
            onDrop={event => onDrop(event, status)}>
            <span className={'size-2 shrink-0 rounded-full ' + CM[status].dot} />
            <span>{ST_LABEL[status]}</span>
            {moveRoute(task.from,status,visible)!.length > 1 && (
              <small className="rounded-md bg-[var(--hover-3)] px-1.5 py-1">{moveRoute(task.from,status,visible)!.length} шага</small>
            )}
          </section>
        ))}
      </div>
    </motion.div>
  );
}
