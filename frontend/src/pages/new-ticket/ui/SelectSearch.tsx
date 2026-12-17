import { Loader2, Search } from 'lucide-react';

// =============================================================================
// Select input
// =============================================================================
export function SelectSearch({
  value,
  placeholder,
  loading,
  onChange,
  onFocus,
}: {
  value: string;
  placeholder: string;
  loading?: boolean;
  onChange: (value: string) => void;
  onFocus?: () => void;
}) {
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

      <input data-embedded
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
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


    </div>
  );
}

export function Dropdown({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-menu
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
