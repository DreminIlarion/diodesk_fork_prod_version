import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ChevronDown, Check, Building2, ArrowRight } from 'lucide-react';

/* ═══ COUNTERPARTY FILTER (с поиском + проформа) ═══ */
export function CounterpartyFilter({
  value,
  options,
  onChange,
  onClear,
  placeholder = 'Все контрагенты',
}: {
  value: string;
  options: { id: string; name: string }[];
  onChange: (id: string) => void;
  onClear: () => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = options.find(o => o.id === value);
  const hasValue = !!value;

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
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    if (!open) setQuery('');
  }, [open]);

  const filtered = query
    ? options.filter(o => o.name.toLowerCase().includes(query.toLowerCase()))
    : options;

  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-2">
      <div ref={containerRef} className="relative flex-1">
        {/* Кнопка */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5
            rounded-xl border text-base transition-all whitespace-nowrap cursor-pointer
            ${open
              ? 'bg-[var(--hover-2)] border-[var(--accent)]/40 text-[var(--text-primary)]'
              : hasValue
                ? 'bg-[var(--hover-2)] border-[var(--border-color)] text-[var(--text-primary)]/90'
                : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-primary)]/50 hover:text-[var(--text-primary)]/70'
            }`}
        >
          <span className="flex items-center gap-2 truncate min-w-0">
            <Building2
              size={16}
              className={`flex-shrink-0 ${hasValue ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]/40'}`}
            />
            <span className="truncate">
              {selected ? selected.name : placeholder}
            </span>
          </span>

          {hasValue ? (
            <span
              role="button"
              tabIndex={0}
              onClick={e => {
                e.stopPropagation();
                onClear();
                setOpen(false);
              }}
              className="ml-1 p-0.5 rounded-md hover:bg-[var(--hover-1)] text-[var(--text-primary)]/40
                         hover:text-[var(--text-primary)]/60 cursor-pointer transition-colors flex-shrink-0"
            >
              <X size={18} />
            </span>
          ) : (
            <ChevronDown
              size={18}
              className={`text-[var(--text-primary)]/40 transition-transform duration-200 flex-shrink-0
                          ${open ? 'rotate-180' : ''}`}
            />
          )}
        </button>

        {/* Дропдаун */}
        {open && (
          <div
            className="absolute z-[100] top-full mt-2 left-0 w-[320px]
                       bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl
                       overflow-hidden"
            style={{ boxShadow: 'var(--shadow-lg)' }}
          >
            {/* Поиск */}
            <div className="p-2 border-b border-[var(--border-color)]">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Поиск контрагента..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[var(--bg-tertiary)]
                             border border-[var(--border-color)] text-base text-[var(--text-primary)]
                             placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--border-hover)]"
                />
              </div>
            </div>

            {/* Список */}
            <div className="py-1.5 max-h-[280px] overflow-y-auto">
              {/* «Все контрагенты» */}
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setOpen(false);
                  setQuery('');
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left text-base transition-colors
                  ${!value
                    ? 'bg-[var(--accent)]/10 text-[var(--text-primary)]'
                    : 'text-[var(--text-primary)]/60 hover:bg-[var(--hover-1)]'
                  }`}
              >
                {!value
                  ? <Check size={18} className="text-[var(--accent)] flex-shrink-0" />
                  : <span className="w-4 flex-shrink-0" />}
                <span>Все контрагенты</span>
              </button>

              <div className="h-px bg-[var(--hover-2)] mx-3 my-1" />

              {filtered.length === 0 ? (
                <div className="px-4 py-6 text-center text-base text-[var(--text-muted)]">
                  Ничего не найдено
                </div>
              ) : (
                filtered.map(cp => {
                  const isSelected = cp.id === value;
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => {
                        onChange(cp.id);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left text-base transition-colors
                        ${isSelected
                          ? 'bg-[var(--accent)]/10 text-[var(--text-primary)]'
                          : 'text-[var(--text-primary)]/70 hover:bg-[var(--hover-1)]'
                        }`}
                    >
                      {isSelected
                        ? <Check size={18} className="text-[var(--accent)] flex-shrink-0" />
                        : <span className="w-4 flex-shrink-0" />}
                      <span className="truncate">{cp.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Проформа: перейти к контрагенту */}
      {hasValue && selected && (
        <button
          type="button"
          onClick={() => navigate(`/counterparties/${selected.id}`)}
          title="Перейти к контрагенту"
          className="flex h-[44px] w-[44px] shrink-0 items-center justify-center
                     rounded-xl border border-[var(--border-color)]
                     bg-[var(--hover-1)] text-[var(--text-primary)]/60
                     transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--accent)]"
        >
          <ArrowRight size={18} />
        </button>
      )}
    </div>
  );
}
