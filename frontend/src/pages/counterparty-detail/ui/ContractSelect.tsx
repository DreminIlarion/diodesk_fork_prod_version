import { useState, useEffect, useRef } from 'react';
import { CheckCircle2, ChevronDown } from 'lucide-react';

export function ContractSelect({
  label,
  value,
  options,
  onChange,
  placeholder = 'Выберите значение',
  required = false,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Если в договоре сохранилось старое значение, которого уже нет в списке,
  // показываем его, а не теряем при редактировании.
  const optionList =
    value && !options.includes(value)
      ? [value, ...options]
      : [...options];

  const selectedIndex = optionList.indexOf(value);
  const selectedLabel =
    selectedIndex >= 0 ? optionList[selectedIndex] : placeholder;

  useEffect(() => {
    if (!open) return;

    const handleOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointer);

    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer);
    };
  }, [open]);

  const focusOption = (index: number) => {
    if (!optionList.length) return;

    const nextIndex = (index + optionList.length) % optionList.length;
    setActiveIndex(nextIndex);

    window.requestAnimationFrame(() => {
      optionRefs.current[nextIndex]?.focus();
    });
  };

  const openAt = (index: number) => {
    if (!optionList.length) return;

    const nextIndex = Math.max(0, Math.min(index, optionList.length - 1));
    setActiveIndex(nextIndex);
    setOpen(true);

    window.requestAnimationFrame(() => {
      optionRefs.current[nextIndex]?.focus();
    });
  };

  const closeMenu = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const chooseOption = (option: string) => {
    onChange(option);
    closeMenu();
  };

  return (
    <div ref={rootRef} className="relative min-w-0">
      <div className="mb-1.5 text-sm text-[var(--text-primary)]/55">
        {label}
        {required && <span className="ml-1 text-[var(--accent)]">*</span>}
      </div>

      <button data-control
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${selectedLabel}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-required={required}
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            openAt(selectedIndex >= 0 ? selectedIndex : 0);
          }
        }}
        onKeyDown={event => {
          if (event.key === 'Escape' && open) {
            event.preventDefault();
            closeMenu();
            return;
          }

          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();

            const direction = event.key === 'ArrowDown' ? 1 : -1;

            if (open) {
              focusOption(activeIndex + direction);
            } else {
              const startIndex =
                selectedIndex >= 0
                  ? selectedIndex
                  : direction > 0
                    ? 0
                    : optionList.length - 1;

              openAt(startIndex);
            }

            return;
          }

          if (
            open &&
            (event.key === 'Enter' || event.key === ' ')
          ) {
            event.preventDefault();

            const option = optionList[activeIndex];
            if (option !== undefined) chooseOption(option);
          }
        }}
        className={`
          flex min-h-[48px] w-full items-center justify-between gap-3
          rounded-xl border px-4 py-3 text-left text-base transition-all
          focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)]
          ${
            open
              ? 'border-[var(--accent)]/40 bg-[var(--hover-2)]'
              : 'border-[var(--border-color)] bg-[var(--hover-2)] hover:border-[var(--accent)]/35'
          }
        `}
      >
        <span
          className={`min-w-0 flex-1 whitespace-normal break-words leading-snug ${
            value
              ? 'text-[var(--text-primary)]'
              : 'text-[var(--text-primary)]/40'
          }`}
          style={{ overflowWrap: 'anywhere' }}
        >
          {selectedLabel}
        </span>

        <ChevronDown
          size={17}
          className={`flex-shrink-0 text-[var(--text-primary)]/45 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div data-menu
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 top-full z-[100] mt-2 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5"
          style={{ boxShadow: 'var(--shadow-lg)' }}
        >
          <div className="max-h-[280px] overflow-y-auto overscroll-contain">
            {optionList.map((option, index) => {
              const selected = option === value;

              return (
                <button
                  key={`${option}-${index}`}
                  ref={element => {
                    optionRefs.current[index] = element;
                  }}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={activeIndex === index ? 0 : -1}
                  onClick={() => chooseOption(option)}
                  onMouseEnter={() => setActiveIndex(index)}
                  onKeyDown={event => {
                    if (event.key === 'Escape') {
                      event.preventDefault();
                      closeMenu();
                    } else if (event.key === 'ArrowDown') {
                      event.preventDefault();
                      focusOption(index + 1);
                    } else if (event.key === 'ArrowUp') {
                      event.preventDefault();
                      focusOption(index - 1);
                    } else if (event.key === 'Home') {
                      event.preventDefault();
                      focusOption(0);
                    } else if (event.key === 'End') {
                      event.preventDefault();
                      focusOption(optionList.length - 1);
                    } else if (
                      event.key === 'Enter' ||
                      event.key === ' '
                    ) {
                      event.preventDefault();
                      chooseOption(option);
                    }
                  }}
                  className={`
                    flex w-full items-center gap-3 rounded-lg px-3.5 py-3
                    text-left text-sm transition-colors
                    ${
                      selected
                        ? 'bg-[var(--accent)]/10 text-[var(--text-primary)]'
                        : 'text-[var(--text-primary)]/75 hover:bg-[var(--hover-2)]'
                    }
                    ${
                      activeIndex === index
                        ? 'ring-1 ring-[var(--accent)]/25'
                        : ''
                    }
                  `}
                >
                  <span
                    className="min-w-0 flex-1 whitespace-normal break-words leading-snug"
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    {option}
                  </span>

                  {selected && (
                    <CheckCircle2
                      size={16}
                      className="flex-shrink-0 text-[var(--accent)]"
                    />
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
