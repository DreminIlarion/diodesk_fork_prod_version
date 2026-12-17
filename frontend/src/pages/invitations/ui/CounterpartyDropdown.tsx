import { useState, useEffect, useRef } from 'react';
import { Building2, Search, X, Check, ChevronDown } from 'lucide-react';
import type { Counterparty } from '@/entities/types';

// ─── Кастомный dropdown для контрагентов ──────────────────────────────────────
export function CounterpartyDropdown({
  value,
  onChange,
  counterparties,
}: {
  value: string;
  onChange: (v: string) => void;
  counterparties: Counterparty[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [dropDirection, setDropDirection] = useState<'down' | 'up'>('down');
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const dropdownHeight = 320;

      if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
        setDropDirection('up');
      } else {
        setDropDirection('down');
      }

      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const selected = counterparties.find(c => c.id === value);

  const filtered = query
    ? counterparties.filter(c =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      (c.inn && c.inn.includes(query)) ||
      (c.legal_name && c.legal_name.toLowerCase().includes(query.toLowerCase()))
    )
    : counterparties;

  return (
    <div ref={ref} className="relative">
      <button data-control type="button" aria-expanded={open}
        ref={buttonRef}
        onClick={() => { setOpen(!open); setQuery(''); }}
        className={`
          w-full flex items-center gap-3 px-4 py-4 rounded-xl text-left text-base
          transition-all duration-150 border
          ${open
            ? 'bg-[var(--hover-2)] border-[var(--accent)]/30 ring-2 ring-red-500/10'
            : value
              ? 'bg-[var(--hover-2)] border-[var(--border-color)] hover:border-[var(--border-color)]'
              : 'bg-[var(--hover-1)] border-[var(--border-color)] hover:bg-[var(--hover-2)]'
          }
        `}
      >
        <Building2 className="w-5 h-5 text-[var(--text-primary)]/40 flex-shrink-0" />
        {selected ? (
          <div className="flex-1 min-w-0">
            <span className="text-[var(--text-primary)] truncate block">{selected.name}</span>
            <span className="text-l text-[var(--text-primary)]/40">ИНН: {selected.inn}</span>
          </div>
        ) : (
          <span className="text-[var(--text-primary)]/40 flex-1">Выберите контрагента...</span>
        )}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {value && (
            <button
              onClick={(e) => { e.stopPropagation(); onChange(''); setOpen(false); }}
              className="p-1 rounded hover:bg-[var(--hover-1)] text-[var(--text-primary)]/25 hover:text-[var(--text-primary)]/50"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown size={16} className={`text-[var(--text-primary)]/25 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {open && (
        <div data-menu
          className={`
            absolute z-50 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl 
            shadow-[var(--shadow-lg)] overflow-hidden
            min-w-[280px] w-auto max-w-[calc(100vw-32px)]
            ${dropDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'}
          `}
          style={{
            left: 0,
            right: 0,
            maxWidth: 'calc(100vw - 32px)',
          }}
        >
          <div className="p-2.5 border-b border-[var(--border-color)]">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/25" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Поиск по названию или ИНН..."
                className="w-full pl-9 pr-3 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-lg text-l text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--border-color)]"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-4 py-6 text-center text-l text-[var(--text-primary)]/25">
                {query ? 'Ничего не найдено' : 'Нет контрагентов'}
              </div>
            ) : (
              filtered.map(cp => {
                const isSelected = cp.id === value;
                return (
                  <button data-selected={isSelected}
                    key={cp.id}
                    onClick={() => { onChange(cp.id); setOpen(false); setQuery(''); }}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 text-left text-l transition-colors
                      ${isSelected ? 'bg-[var(--hover-2)] text-[var(--text-primary)]' : 'text-[var(--text-primary)]/70 hover:bg-[var(--hover-2)]'}
                    `}
                  >
                    {isSelected
                      ? <Check size={14} className="text-[var(--accent)] flex-shrink-0" />
                      : <span className="w-[14px] flex-shrink-0" />
                    }
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{cp.name}</p>
                      <p className="text-l text-[var(--text-primary)]/40 truncate">
                        {cp.legal_name} · ИНН: {cp.inn}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
