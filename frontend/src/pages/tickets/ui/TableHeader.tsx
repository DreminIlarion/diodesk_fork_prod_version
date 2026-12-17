import type { ReactNode } from 'react';

/* ═══ TABLE HEADER ═══ */
export function TableHeader({ showAssigneeCol }: { showAssigneeCol: boolean }) {
  const cols: { label: ReactNode; align?: string }[] = [
    { label: <><span>Тема /</span><br /><span>Номер</span></> },
    { label: <><span>Контрагент /</span><br /><span>Проект</span></> },
    { label: showAssigneeCol ? <><span>Исполнитель /</span><br /><span>Автор</span></> : '' },
    { label: 'Статус' },
    { label: 'Приоритет' },
    { label: 'Дата', align: 'text-right' },
    { label: '' },
  ];
  return (
    <div
      className="hidden lg:grid px-4 py-2 text-xs
                 font-semibold text-[var(--text-secondary)] border-b border-[var(--border-color)]"
      style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr) minmax(0,1fr) 160px 120px 110px 50px' }}
    >
      {cols.map((c, i) => (
        <div key={i} className={c.align || ''}>{c.label}</div>
      ))}
    </div>
  );
}
