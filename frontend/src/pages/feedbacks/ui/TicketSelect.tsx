import { useAuthStore } from '@/entities/session/model/authStore';
import { isCustomerParticipant } from '@/entities/ticket/customer';
import { directories } from '@/entities/api/directories';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Check, ChevronDown, Ticket, Search } from 'lucide-react';

import { type TicketOption } from '../model/types';
import { useDropdownPosition } from '../model/useDropdownPosition';
import { INPUT_CLS } from '../model/config';

/* ==========================================================================
   TICKET SELECT
   ========================================================================== */
export function TicketSelect({
  value,
  label,
  onChange,
  disabled = false,
  placeholder = 'Выберите заявку',
}: {
  value: string;
  label?: string;
  onChange: (id: string, label: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const user = useAuthStore(s=>s.user);
  const uid = user?.id || user?.user_id || '';
  const customer = user?.roles?.some(r=>r==='customer'||r==='customer_admin');
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<TicketOption[]>([]);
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
        const response = await directories.tickets();

        const closed = response.items.filter(
          ticket => ticket.status === 'closed' && (!customer || isCustomerParticipant(ticket,uid)),
        );

        const query = search.trim().toLowerCase();

        const filtered = query
          ? closed.filter(
              (ticket: any) =>
                String(ticket.title || '').toLowerCase().includes(query) ||
                String(ticket.number || '').toLowerCase().includes(query),
            )
          : closed;

        setOptions(
          filtered.map((ticket: any) => ({
            id: ticket.id,
            number: String(ticket.number),
            title: String(ticket.title || ''),
          })),
        );
      } catch {
        setOptions([]);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(load, search ? 250 : 0);

    return () => clearTimeout(timer);
  }, [open, search, customer, uid]);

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
                placeholder="Номер или название заявки..."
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
              Все заявки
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
              options.map((option) => (
                <button data-selected={option.id === value}
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onChange(
                      option.id,
                      `#${option.number} — ${option.title}`,
                    );
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left hover:bg-[var(--hover-2)]"
                >
                  <Ticket className="h-4 w-4 shrink-0 text-[var(--text-primary)]/35" />

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs text-[var(--text-primary)]/45">
                      #{option.number}
                    </p>

                    <p className="truncate text-sm text-[var(--text-primary)]">
                      {option.title}
                    </p>
                  </div>

                  {value === option.id && (
                    <Check className="h-4 w-4 text-emerald-500" />
                  )}
                </button>
              ))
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
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="
          flex w-full items-center gap-3 rounded-xl
          border border-[var(--border-color)]
          bg-[var(--hover-2)] px-4 py-3
          text-left text-base
          transition-colors
          hover:bg-[var(--hover-3)]
          disabled:cursor-not-allowed disabled:opacity-50
        "
      >
        <Ticket className="h-5 w-5 shrink-0 text-[var(--text-primary)]/40" />

        <span
          className={`min-w-0 flex-1 truncate ${
            label
              ? 'text-[var(--text-primary)]'
              : 'text-[var(--text-primary)]/40'
          }`}
        >
          {label || placeholder}
        </span>

        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-primary)]/35" />
      </button>

      {dropdown}
    </>
  );
}
