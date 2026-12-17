import { useState, useEffect, useRef } from 'react';
import { Loader2, ChevronDown, Search, Check } from 'lucide-react';
import { type UserOption } from '../model/types';
import { getUserName } from '../lib/helpers';
import { Avatar } from './Avatar';

/* ═══════════════════════════════════════════════════════════════
   SEARCHABLE USER PICKER
═══════════════════════════════════════════════════════════════ */
export function ProjectUserPicker({
  label,
  value,
  options,
  loading,
  disabled,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  options: UserOption[];
  loading: boolean;
  disabled?: boolean;
  placeholder: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedUser = options.find(option => option.id === value);
  const queryLower = query.trim().toLowerCase();

  const filteredOptions = options.filter(option => {
    if (!queryLower) return true;

    const name = getUserName(option).toLowerCase();
    const email = option.email?.toLowerCase() ?? '';

    return name.includes(queryLower) || email.includes(queryLower);
  });

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  let selectedLabel = placeholder;

  if (selectedUser) {
    selectedLabel = getUserName(selectedUser);
  } else if (value) {
    selectedLabel = `Пользователь не найден (${value.slice(0, 8)})`;
  }

  return (
    <div ref={rootRef} className="relative">
      <label className="block mb-2 text-sm font-medium text-[var(--text-secondary)]">
        {label}
      </label>

      <button data-control
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
        className="w-full flex items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] px-4 py-3 text-left text-sm text-[var(--text-primary)] outline-none hover:border-[var(--text-muted)] focus:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="min-w-0 truncate">{selectedLabel}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[var(--text-muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div data-menu className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-xl">
          <div className="border-b border-[var(--border-color)] p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-[var(--text-muted)]" />

              <input
                autoFocus
                value={query}
                onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') event.preventDefault();
                }}
                placeholder="Поиск пользователя..."
                className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--hover-2)] py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-1">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--accent)]" />
              </div>
            ) : filteredOptions.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-[var(--text-muted)]">
                Пользователи не найдены
              </p>
            ) : (
              filteredOptions.map(option => {
                const isSelected = option.id === value;
                const name = getUserName(option);

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(option.id);
                      setQuery('');
                      setOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent-soft)]'
                        : 'hover:bg-[var(--hover-2)]'
                    }`}
                  >
                    <Avatar src={option.avatar_url} name={name} size="sm" />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
                        {name}
                      </span>

                      {option.email && (
                        <span className="mt-0.5 block truncate text-xs text-[var(--text-muted)]">
                          {option.email}
                        </span>
                      )}
                    </span>

                    {isSelected && (
                      <Check className="w-4 h-4 shrink-0 text-[var(--accent)]" />
                    )}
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
