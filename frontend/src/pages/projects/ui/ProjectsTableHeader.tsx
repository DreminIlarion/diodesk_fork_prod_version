import type { ReactNode } from 'react';

/* ═══ TABLE HEADER ═══ */
export function ProjectsTableHeader() {
  const cols: { label: ReactNode; align?: string }[] = [
    { label: <>Проект<br />/ Ключ</> },
    { label: 'Описание' },
    { label: 'Статус' },
    { label: 'Создан', align: 'text-right' },
    { label: '' },
  ];

  return (
    <div
      className="hidden lg:grid px-5 py-3 text-[13px] uppercase tracking-widest
                 font-semibold text-[var(--text-primary)]/25 border-b border-[var(--border-color)]"
      style={{ gridTemplateColumns: 'minmax(0,2.2fr) minmax(0,2fr) 160px 220px 44px' }}
    >
      {cols.map((c, i) => (
        <div key={i} className={c.align || ''}>{c.label}</div>
      ))}
    </div>
  );
}
