import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { X, ChevronDown, Filter, Check } from 'lucide-react';
import { type ProjectRole } from '../model/types';
import { ROLE_OPTIONS } from '../model/config';

/* ═══ ROLE DROPDOWN ═══ */
export function RoleDropdown({ value, onChange }: { value: ProjectRole; onChange: (v: ProjectRole) => void }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [openUp, setOpenUp] = useState(false);
  const [alignRight, setAlignRight] = useState(false);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setOpenUp(window.innerHeight - rect.bottom < 200);
    setAlignRight(window.innerWidth - rect.left < 220);
  }, [open]);

  const selected = ROLE_OPTIONS.find(o => o.value === value);
  const isFiltered = value !== 'all';

  return (
    <div ref={containerRef} className="relative">
      <button ref={btnRef} type="button" onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-base transition-all whitespace-nowrap cursor-pointer
          ${open
            ? 'bg-[var(--accent-soft)] border-[var(--accent)]/30 text-[var(--text-primary)]'
            : isFiltered
              ? 'bg-red-500/5 border-[var(--accent)]/15 text-[var(--text-primary)]'
              : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]'
          }`}>
        <Filter size={16} className={isFiltered ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'} />
        <span>{selected?.label}</span>
        {isFiltered ? (
          <span onClick={e => { e.stopPropagation(); onChange('all'); setOpen(false); }}
            className="ml-0.5 p-0.5 rounded-md hover:bg-[var(--hover-1)] text-[var(--text-muted)]
                       hover:text-[var(--text-secondary)] cursor-pointer transition-colors">
            <X size={14} />
          </span>
        ) : (
          <ChevronDown size={16}
            className={`text-[var(--text-muted)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        )}
      </button>

      {open && (
        <div className={`absolute z-[100] min-w-[240px] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl overflow-hidden
          ${openUp ? 'bottom-full mb-2' : 'top-full mt-2'} ${alignRight ? 'right-0' : 'left-0'}`}
          style={{ boxShadow: 'var(--shadow-lg)' }}>
          <div className="py-1.5">
            {ROLE_OPTIONS.map(opt => {
              const active = opt.value === value;
              return (
                <button type="button" key={opt.value}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left text-base transition-colors
                    ${active
                      ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--hover-1)]'
                    }`}>
                  {active
                    ? <Check size={16} className="text-[var(--accent)] flex-shrink-0" />
                    : <span className="w-4 flex-shrink-0" />}
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
