import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
  icon?: ReactNode;
  dot?: string;
  color?: string;
}

type FilterDropdownProps = {
  label: string;
  icon?: ReactNode;
  options: DropdownOption[];
  placeholder?: string;
  searchable?: boolean;
  required?: boolean;
  loading?: boolean;
} & (
  | { multiple: true; value: string[]; onChange: (value: string[]) => void }
  | { multiple?: false; value: string; onChange: (value: string) => void }
);

export function FilterDropdown(props: FilterDropdownProps) {
  const { label, icon, options, placeholder = 'Все', searchable, loading } = props;
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = props.multiple ? props.value : props.value ? [props.value] : [];
  const first = options.find(option => selected.includes(option.value));
  const term = query.trim().toLowerCase();
  const matches = term ? options.filter(option =>
    option.label.toLowerCase().includes(term) || option.sublabel?.toLowerCase().includes(term)
  ) : options;

  useEffect(() => {
    if (!open || !searchable) return;
    const frame = requestAnimationFrame(() => search.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open, searchable]);

  function clear() {
    if (props.multiple) props.onChange([]);
    else props.onChange('');
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div className="desk-filter">
      <Menu.Root modal={false} open={open} onOpenChange={next => {
        setOpen(next);
        if (!next) setQuery('');
      }}>
        <Menu.Trigger ref={trigger} data-control data-active={!!selected.length}
          className="desk-filter-trigger" aria-label={first ? `${label}: ${first.label}` : label}>
          {first?.icon ?? icon}
          {first?.dot && <span className={`size-2 rounded-full ${first.dot}`} />}
          <span className="truncate">{first?.label ?? label}</span>
          {selected.length > 1 && <span className="desk-filter-count">+{selected.length - 1}</span>}
          {(props.required || !selected.length) && <ChevronDown size={17} />}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content data-menu className="desk-filter-menu" align="start" sideOffset={7}
            collisionPadding={12} aria-label={label}>
            {searchable && (
              <div className="desk-filter-search">
                <Search size={16} />
                <input ref={search} value={query} aria-label={`Поиск: ${label}`} placeholder="Поиск..."
                  onChange={event => setQuery(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'ArrowDown' || event.key === 'Enter') {
                      event.preventDefault();
                      event.currentTarget.closest('[data-menu]')?.querySelector<HTMLElement>('[data-choice]')?.focus();
                    }
                    if (event.key !== 'Escape' && event.key !== 'Tab') event.stopPropagation();
                  }} />
              </div>
            )}
            <div className="desk-filter-list">
              {!props.required && !props.multiple && !term && (
                <Menu.Item data-selected={!selected.length} onSelect={clear}>
                  <span className="flex-1">{placeholder}</span>
                  {!selected.length && <Check size={17} />}
                </Menu.Item>
              )}
              {loading ? (
                <div role="status"><Loader2 size={18} className="animate-spin" />Загрузка…</div>
              ) : !matches.length ? (
                <div role="status">Ничего не найдено</div>
              ) : matches.map(option => {
                const checked = selected.includes(option.value);
                return (
                  <Menu.CheckboxItem key={option.value} data-choice checked={checked}
                    textValue={option.label} onSelect={event => {
                      if (props.multiple) {
                        event.preventDefault();
                        props.onChange(checked
                          ? selected.filter(value => value !== option.value)
                          : [...selected, option.value]);
                      } else props.onChange(option.value);
                    }}>
                    {option.icon}
                    {option.dot && <span className={`size-2 rounded-full ${option.dot}`} />}
                    <span className="min-w-0 flex-1">
                      <span className={option.color ? `rounded-lg border px-2 py-1 ${option.color}` : ''}>
                        {option.label}
                      </span>
                      {option.sublabel && <small>{option.sublabel}</small>}
                    </span>
                    <Menu.ItemIndicator><Check size={17} /></Menu.ItemIndicator>
                  </Menu.CheckboxItem>
                );
              })}
            </div>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
      {!props.required && !!selected.length && (
        <button type="button" className="desk-filter-clear" aria-label={`Сбросить: ${label}`} onClick={clear}>
          <X size={16} />
        </button>
      )}
    </div>
  );
}
