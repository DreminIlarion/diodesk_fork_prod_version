import { useState, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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

  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);

  function close() {
    setOpen(false);
    setQuery('');
    trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    function position() {
      if (!trigger.current || !menu.current) return;
      const rect = trigger.current.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const above = rect.top - top - 16;
      const below = bottom - rect.bottom - 16;
      const up = below < 300 && above > below;
      const width = Math.min(Math.max(310, rect.width), window.innerWidth - 24);
      const height = Math.min(300, bottom - top - 24, Math.max(170, up ? above : below));
      const y = Math.max(top + 12, Math.min(bottom - height - 12,
        up ? rect.top - height - 6 : rect.bottom + 6));
      Object.assign(menu.current.style, {
        width: width + 'px', height: height + 'px', top: y + 'px',
        left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)) + 'px',
      });
    }
    function outside(event: Event) {
      const node = event.target as Node;
      if (!rootRef.current?.contains(node) && !menu.current?.contains(node)) {
        setOpen(false);
        setQuery('');
      }
    }
    position();
    if (window.matchMedia('(pointer: fine)').matches) search.current?.focus({ preventScroll: true });
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    viewport?.addEventListener('resize', position);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      viewport?.removeEventListener('resize', position);
    };
  }, [open]);

  let selectedLabel = placeholder;

  if (selectedUser) {
    selectedLabel = getUserName(selectedUser);
  } else if (value) {
    selectedLabel = `Пользователь не найден (${value.slice(0, 8)})`;
  }

  return (
    <div ref={rootRef} className="relative min-w-0" onKeyDown={event => {
      if (open && event.key === 'Escape') {
        event.stopPropagation();
        event.preventDefault();
        close();
      }
    }}>
      <label className="block mb-2 text-sm font-medium text-[var(--text-secondary)]">
        {label}
      </label>

      <button ref={trigger} data-control
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-expanded={open}
        onClick={() => open ? close() : setOpen(true)}
        className="w-full flex items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] px-4 py-3 text-left text-sm text-[var(--text-primary)] outline-none hover:border-[var(--text-muted)] focus:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="min-w-0 truncate">{selectedLabel}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[var(--text-muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && createPortal(
        <div ref={menu} data-menu className="fixed flex flex-col z-[1200] text-[var(--text-primary)] overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-xl">
          <div className="border-b border-[var(--border-color)] p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-[var(--text-muted)]" />

              <input
                ref={search}
                aria-label="Поиск по имени или почте"
                value={query}
                onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    if (!loading && filteredOptions.length === 1) {
                      onChange(filteredOptions[0].id);
                      close();
                    }
                  }
                }}
                placeholder="Имя или электронная почта"
                className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--hover-2)] py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="min-h-0 overflow-y-auto overscroll-contain p-1">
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
                      close();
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
        </div>, document.body
      )}
    </div>
  );
}
