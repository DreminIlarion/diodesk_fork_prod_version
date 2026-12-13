import { useState, useEffect, useRef, useLayoutEffect, type ReactNode } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';
import { type DropdownOption } from '../model/types';

/* ──────────────
   FILTER DROPDOWN
   ────────────── */
export function FilterDropdown({
  label,
  icon,
  options,
  value,
  onChange,
  placeholder = 'Все',
  searchable = false,
}: {
  label: string;
  icon?: ReactNode;
  options: DropdownOption[];
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [openUp, setOpenUp] = useState(false);
  const [alignRight, setAlignRight] = useState(false);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (open && searchable) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
    if (!open) setQuery('');
  }, [open, searchable]);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setOpenUp(window.innerHeight - rect.bottom < 260);
    setAlignRight(window.innerWidth - rect.left < 240);
  }, [open]);

  const selected = options.find(o => o.value === value);

  const filtered = query
    ? options.filter(o =>
        o.label.toLowerCase().includes(query.toLowerCase()) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(query.toLowerCase()))
      )
    : options;

  return (
    <div ref={containerRef} className="relative">
      <p className="text-sm uppercase tracking-wider text-[var(--text-primary)]/40 mb-1.5 flex items-center gap-2">
        {icon}
        {label}
      </p>

      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(!open)}
        className={`
          w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl border text-base transition-all
          ${open
            ? 'bg-[var(--hover-3)] border-[var(--accent)]/30 text-[var(--text-primary)]'
            : value
              ? 'bg-[var(--hover-2)] border-[var(--border-color)] text-[var(--text-primary)]/90'
              : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-primary)]/50 hover:border-[var(--border-color)] hover:text-[var(--text-primary)]/70'
          }
        `}
      >
        <span className="truncate">
          {selected ? selected.label : placeholder}
        </span>

        <div className="flex items-center gap-1 flex-shrink-0">
          {value ? (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setOpen(false);
              }}
              className="p-0.5 rounded hover:bg-[var(--hover-1)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60 transition-colors cursor-pointer"
            >
              <X size={14} />
            </span>
          ) : (
            <ChevronDown
              size={16}
              className={`text-[var(--text-primary)]/25 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          )}
        </div>
      </button>

      {open && (
        <div
          className={`
            absolute z-[100] min-w-[220px] w-full max-w-[320px]
            bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl overflow-hidden
            ${openUp ? 'bottom-full mb-2' : 'top-full mt-2'}
            ${alignRight ? 'right-0' : 'left-0'}
          `}
          style={{ boxShadow: 'var(--shadow-lg)' }}
        >
          {searchable && (
            <div className="p-2 border-b border-[var(--border-color)]">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/25" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Поиск..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg glass-card border border-[var(--border-color)]
                             text-sm text-[var(--text-primary)] placeholder-white/25 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto py-1">
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className={`
                w-full flex items-center gap-3 px-4 py-2.5 text-left text-base transition-colors
                ${!value ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]' : 'text-[var(--text-primary)]/55 hover:glass-card'}
              `}
            >
              {!value ? <Check size={16} className="text-[var(--accent)]" /> : <span className="w-4" />}
              <span>{placeholder}</span>
            </button>

            <div className="h-px bg-[var(--hover-2)] mx-3 my-1" />

            {filtered.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-[var(--text-primary)]/40">
                Ничего не найдено
              </div>
            ) : (
              filtered.map(opt => {
                const active = opt.value === value;
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`
                      w-full flex items-center gap-3 px-4 py-2.5 text-left text-base transition-colors
                      ${active ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]' : 'text-[var(--text-primary)]/65 hover:glass-card'}
                    `}
                  >
                    {active ? (
                      <Check size={16} className="text-[var(--accent)] flex-shrink-0" />
                    ) : (
                      <span className="w-4 flex-shrink-0" />
                    )}

                    {opt.icon}

                    <div className="min-w-0">
                      <span className="block truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="block text-sm text-[var(--text-primary)]/40 truncate">
                          {opt.sublabel}
                        </span>
                      )}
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
