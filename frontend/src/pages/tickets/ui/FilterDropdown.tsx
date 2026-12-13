import { useState, useEffect, useRef } from 'react';
import { Search, Loader2, X, ChevronDown, Check } from 'lucide-react';
import { type FilterDropdownProps, type DropdownOption } from '../model/types';

/* ═══ FILTER DROPDOWN ═══ */
export function FilterDropdown({
  label, icon, options, value, onChange,
  placeholder = 'Все', searchable = false, loading = false, multiple = false,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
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
    if (open && searchable) setTimeout(() => inputRef.current?.focus(), 50);
    if (!open) setQuery('');
  }, [open, searchable]);

  const selectedValues = multiple
    ? (Array.isArray(value) ? value : [])
    : [value as string].filter(Boolean);

  const selected = multiple
    ? options.filter(o => selectedValues.includes(o.value))
    : options.find(o => o.value === value);

  const filtered = query
    ? options.filter(o =>
      o.label.toLowerCase().includes(query.toLowerCase()) ||
      o.sublabel?.toLowerCase().includes(query.toLowerCase()))
    : options;

  const hasValue = selectedValues.length > 0;

  return (
    <div ref={ref} className="relative">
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
          {icon && (
            <span className={`flex-shrink-0 ${hasValue ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]/40'}`}>
              {icon}
            </span>
          )}
          {hasValue ? (
            <span className="flex items-center gap-2 truncate min-w-0">
              {multiple ? (
                (selected as DropdownOption[]).length === 1 ? (
                  <>
                    {(selected as DropdownOption[])[0].color && (
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: `var(--${(selected as DropdownOption[])[0].color}-text)` }} />
                    )}
                    <span className="truncate">{(selected as DropdownOption[])[0].label}</span>
                  </>
                ) : (
                  <>
                    <span className="truncate">{(selected as DropdownOption[])[0].label}</span>
                    <span className="text-[var(--text-primary)]/40 flex-shrink-0">
                      +{(selected as DropdownOption[]).length - 1}
                    </span>
                  </>
                )
              ) : (
                <>
                  {(selected as DropdownOption)?.color && (
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: `var(--${(selected as DropdownOption).color}-text)` }} />
                  )}
                  <span className="truncate">{(selected as DropdownOption)?.label}</span>
                </>
              )}
            </span>
          ) : (
            <span className="truncate">{label}</span>
          )}
        </span>

        {loading ? (
          <Loader2 size={18} className="text-[var(--text-primary)]/40 animate-spin flex-shrink-0" />
        ) : hasValue ? (
          <span
            role="button"
            tabIndex={0}
            onClick={e => { e.stopPropagation(); onChange(multiple ? [] : ''); setOpen(false); }}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation(); onChange(multiple ? [] : ''); setOpen(false);
              }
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

      {open && (
        <div
          className="absolute z-[100] top-full mt-2 left-0 w-[280px]
                     bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl
                     overflow-hidden"
          style={{ boxShadow: 'var(--shadow-lg)' }}
        >
          {searchable && (
            <div className="p-2 border-b border-[var(--border-color)]">
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Поиск..."
                  className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-[var(--bg-tertiary)]
                             border border-[var(--border-color)] text-base text-[var(--text-primary)]
                             placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--border-hover)]"
                />
              </div>
            </div>
          )}
          <div className="py-1.5 max-h-[300px] overflow-y-auto">
            {!multiple && (
              <button
                type="button"
                onClick={() => { onChange(''); setOpen(false); setQuery(''); }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left text-base transition-colors
                  ${!value
                    ? 'bg-[var(--accent)]/10 text-[var(--text-primary)]'
                    : 'text-[var(--text-primary)]/60 hover:bg-[var(--hover-1)]'
                  }`}
              >
                {!value
                  ? <Check size={18} className="text-[var(--accent)] flex-shrink-0" />
                  : <span className="w-4 flex-shrink-0" />}
                <span>{placeholder}</span>
              </button>
            )}
            <div className="h-px bg-[var(--hover-2)] mx-3 my-1" />
            {loading ? (
              <div className="px-4 py-6 text-center text-base text-[var(--text-muted)]">
                <Loader2 size={18} className="animate-spin mx-auto mb-2" /> Загрузка...
              </div>
            ) : filtered.length === 0 ? (
              <div className="px-4 py-6 text-center text-base text-[var(--text-muted)]">
                Ничего не найдено
              </div>
            ) : filtered.map(option => {
              const isSelected = selectedValues.includes(option.value);
              return (
                <button
                  type="button"
                  key={option.value}
                  onClick={() => {
                    if (multiple) {
                      const current = Array.isArray(value) ? value : [];
                      onChange(
                        current.includes(option.value)
                          ? current.filter(v => v !== option.value)
                          : [...current, option.value]
                      );
                    } else {
                      onChange(option.value);
                      setOpen(false);
                      setQuery('');
                    }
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
                  {option.color ? (
                    <span className={`px-2.5 py-1 rounded-lg text-base font-medium border ${option.color}`}>
                      {option.label}
                    </span>
                  ) : (
                    <div className="min-w-0 overflow-hidden">
                      <span className="block truncate">{option.label}</span>
                      {option.sublabel && (
                        <span className="block text-base text-[var(--text-muted)] truncate">
                          {option.sublabel}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
