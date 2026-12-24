import { directories } from '@/entities/api/directories';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Check, ChevronDown, User, Search } from 'lucide-react';
import { type UserOption } from '../model/types';
import { useDropdownPosition } from '../model/useDropdownPosition';
import { INPUT_CLS } from '../model/config';
import { initials } from '../lib/helpers';

/* ==========================================================================
   AUTHOR SELECT
   ========================================================================== */
export function AuthorSelect({
  value,
  label,
  onChange,
}: {
  value: string;
  label?: string;
  onChange: (id: string, label: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const dropdownStyle = useDropdownPosition(triggerRef, open);

  useEffect(() => {
    if (!open) return;

    const handler = (event: MouseEvent) => {
      if (triggerRef.current?.contains(event.target as Node)) return;
      if (dropdownRef.current?.contains(event.target as Node)) return;

      setOpen(false);
    };

    document.addEventListener('mousedown', handler);

    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const load = async () => {
      setLoading(true);

      try {
        const response = await directories.users();
        const query = search.trim().toLowerCase();

        const filtered = query
          ? response.items.filter(
              (user: any) =>
                String(user.full_name || '').toLowerCase().includes(query) ||
                String(user.username || '').toLowerCase().includes(query) ||
                String(user.email || '').toLowerCase().includes(query),
            )
          : response.items;

        setOptions(filtered.map(user => ({ ...user, full_name: user.full_name ?? undefined })));
      } catch {
        setOptions([]);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(load, search ? 250 : 0);

    return () => clearTimeout(timer);
  }, [open, search]);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }

    setSearch('');
  }, [open]);

  const dropdown = open
    ? createPortal(
        <div
          data-menu="portal" ref={dropdownRef}
          style={dropdownStyle}
          className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]"
        >
          <div className="border-b border-[var(--border-color)] p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-primary)]/35" />

              <input
                ref={inputRef}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Поиск автора..."
                className={INPUT_CLS + ' pl-10'}
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto p-2">
            <button
              type="button"
              onClick={() => {
                onChange('', '');
                setOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm text-[var(--text-primary)]/65 hover:bg-[var(--hover-2)]"
            >
              Все авторы
              {!value && <Check className="h-4 w-4 text-emerald-500" />}
            </button>

            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : options.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--text-primary)]/40">
                Ничего не найдено
              </p>
            ) : (
              options.map((option) => {
                const name =
                  option.full_name ||
                  option.username ||
                  option.email;

                return (
                  <button data-selected={option.id === value}
                    key={option.id}
                    type="button"
                    onClick={() => {
                      onChange(option.id, name);
                      setOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left hover:bg-[var(--hover-2)]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold text-white">
                      {initials(name)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {name}
                      </p>

                      <p className="truncate text-xs text-[var(--text-primary)]/40">
                        {option.email}
                      </p>
                    </div>

                    {value === option.id && (
                      <Check className="h-4 w-4 text-emerald-500" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button data-control aria-expanded={open}
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="
          flex w-full items-center gap-3 rounded-xl
          border border-[var(--border-color)]
          bg-[var(--hover-2)] px-4 py-3
          text-left text-base
          transition-colors
          hover:bg-[var(--hover-3)]
        "
      >
        <User className="h-5 w-5 shrink-0 text-[var(--text-primary)]/40" />

        <span
          className={`min-w-0 flex-1 truncate ${
            label
              ? 'text-[var(--text-primary)]'
              : 'text-[var(--text-primary)]/40'
          }`}
        >
          {label || 'Выберите автора'}
        </span>

        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-primary)]/35" />
      </button>

      {dropdown}
    </>
  );
}
