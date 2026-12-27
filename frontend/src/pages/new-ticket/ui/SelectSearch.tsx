import { useLayoutEffect, useRef } from 'react';
import { Loader2, Search, X } from 'lucide-react';

// =============================================================================
// Select input
// =============================================================================
export function SelectSearch({
  value,
  placeholder,
  loading,
  onChange,
  onFocus,
  clearLabel,
}: {
  value: string;
  placeholder: string;
  loading?: boolean;
  onChange: (value: string) => void;
  clearLabel?: string;
  onFocus?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div data-control
      className="
        group flex h-[52px] w-full items-center
        overflow-hidden rounded-xl
        border border-[var(--border-color)]
        bg-[var(--hover-1)]
        transition-colors
        focus-within:border-[var(--accent)]
      "
    >
      <div className="flex h-full w-12 shrink-0 items-center justify-center">
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]/45" />
        ) : (
          <Search className="h-5 w-5 text-[var(--text-primary)]/45" />
        )}
      </div>

      <input ref={input} data-embedded
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onFocus={event => {
          if (clearLabel) event.currentTarget.select();
          onFocus?.();
        }}
        className="
          h-full min-w-0 flex-1
          !border-0 !bg-transparent !p-0
          text-base text-[var(--text-primary)]
          !outline-none !ring-0
          placeholder:text-[var(--text-primary)]/35
        "
        style={{
          border: 'none',
          outline: 'none',
          boxShadow: 'none',
          background: 'transparent',
          WebkitAppearance: 'none',
          appearance: 'none',
        }}
      />
      {clearLabel && value && (
        <button type="button" aria-label={clearLabel} title={clearLabel}
          className="mr-1 grid size-9 shrink-0 place-items-center rounded-lg hover:bg-[var(--hover-2)]"
          onClick={() => {
            onChange('');
            input.current?.focus({ preventScroll: true });
          }}>
          <X size={17}/>
        </button>
      )}
    </div>
  );
}

export function Dropdown({
  children,
}: {
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const menu = ref.current;
    const field = menu?.parentElement;
    if (!menu || !field) return;
    const place = () => {
      const rect = field.getBoundingClientRect();
      const footer = field.closest('.nt-form')?.querySelector('.nt-nav')?.getBoundingClientRect();
      const below = Math.min(window.innerHeight, footer?.top ?? window.innerHeight) - rect.bottom - 12;
      const above = rect.top - 88;
      const up = below < Math.min(245,menu.scrollHeight) && above > below;
      menu.style.top = up ? 'auto' : '100%';
      menu.style.bottom = up ? 'calc(100% + 6px)' : 'auto';
      menu.style.maxHeight = Math.max(100, Math.min(292, up ? above : below))+'px';
    };
    place();
    window.addEventListener('resize',place);
    window.addEventListener('scroll',place);
    return () => {
      window.removeEventListener('resize',place);
      window.removeEventListener('scroll',place);
    };
  },[children]);
  return (
    <div ref={ref} data-menu
      className="
        absolute left-0 right-0 top-full z-50 mt-2
        max-h-80 overflow-y-auto
        rounded-xl border border-[var(--border-color)]
        bg-[var(--bg-primary)]
        p-1.5 shadow-2xl
      "
    >
      {children}
    </div>
  );
}

export function DropdownEmpty({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="px-4 py-7 text-center text-base text-[var(--text-primary)]/45">
      {children}
    </div>
  );
}
