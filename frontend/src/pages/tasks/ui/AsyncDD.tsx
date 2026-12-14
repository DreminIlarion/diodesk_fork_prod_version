import { handleOptionKey } from '../lib/optionKeys';
import { useState, useCallback, useEffect, useRef } from 'react';
import React from 'react';
import { createPortal } from 'react-dom';
import { Search, Loader2, X, Check, ChevronDown } from 'lucide-react';
import { type DDOpt } from '../model/types';
import { useDDPos } from '../lib/dropdownPosition';

export function AsyncDD({ value, onChange, loadFn, placeholder, icon: LI, disabled, wide }: {
  value: string; onChange: (v: string) => void;
  loadFn: (q: string, p: number) => Promise<{ items: DDOpt[]; hasNext: boolean }>;
  placeholder?: string; icon?: React.ComponentType<{ className?: string }>;
  disabled?: boolean; wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState<DDOpt[]>([]);
  const [ld, setLd] = useState(false);
  const [ldMore, setLdMore] = useState(false);
  const [pg, setPg] = useState(1);
  const [more, setMore] = useState(false);
  const [selLbl, setSelLbl] = useState('');
  const tRef = useRef<HTMLDivElement>(null);
  const dRef = useRef<HTMLDivElement>(null);
  const iRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);
  const [failed, setFailed] = useState(false);
  const pos = useDDPos(tRef, open, wide);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (!tRef.current?.contains(e.target as Node) && !dRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  const doLoad = useCallback(async (search: string, page: number, append = false) => {
    const id = ++requestId.current;
    setFailed(false);
    append ? setLdMore(true) : setLd(true);
    try {
      const r = await loadFn(search, page);
      if (id !== requestId.current) return;
      setOpts(prev => append ? [...prev, ...r.items] : r.items);
      setMore(r.hasNext);
      setPg(page);
    } catch {
      if (id === requestId.current) setFailed(true);
    } finally {
      if (id === requestId.current) {
        setLd(false);
        setLdMore(false);
      }
    }
  }, [loadFn]);

  useEffect(() => {
    if (!open) {
      setQ('');
      return;
    }
    iRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setLd(true);
    setFailed(false);
    setOpts([]);
    setMore(false);
    const timer = setTimeout(() => void doLoad(q, 1), q ? 300 : 0);
    return () => {
      clearTimeout(timer);
      requestId.current++;
    };
  }, [q, open, doLoad]);

  const selected = useRef<DDOpt | undefined>(undefined);
  useEffect(() => {
    if (!value) {
      selected.current = undefined;
      setSelLbl('');
      return;
    }
    const match = opts.find(option => option.value === value);
    if (match) selected.current = match;
    if (selected.current?.value === value) {
      setSelLbl(selected.current.label);
      return;
    }
    let cancelled = false;
    loadFn('', 1).then(result => {
      if (cancelled) return;
      selected.current = result.items.find(option => option.value === value);
      setSelLbl(selected.current?.label ?? '…');
    }).catch(() => { if (!cancelled) setSelLbl('…'); });
    return () => { cancelled = true; };
  }, [value, opts, loadFn]);

  const dd = open
    ? createPortal(
      <div data-menu="portal" onKeyDown={event => handleOptionKey(event, () => {
        setOpen(false);
        tRef.current?.querySelector<HTMLElement>('[data-control]')?.focus();
      })} ref={dRef} style={pos} className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-xl overflow-hidden">
        <div className="p-2 border-b border-[var(--border-color)]">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-primary)]/30" />
            <input ref={iRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск..."
              className="w-full pl-8 pr-3 py-2 bg-[var(--hover-1)] border border-[var(--border-color)] rounded-lg text-sm text-[var(--text-primary)] placeholder-[var(--text-primary)]/40 focus:outline-none" />
          </div>
        </div>
        <div className="overflow-y-auto max-h-[280px] p-1">
          <div data-selected={!value} role="button" tabIndex={0} onClick={() => { onChange(''); setOpen(false); }}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer ${!value ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-medium' : 'hover:bg-[var(--hover-2)] text-[var(--text-primary)]/60'
              }`}>
            <span>—</span><span className="flex-1">Не выбрано</span>
            {!value && <Check className="w-4 h-4 text-[var(--accent)]" />}
          </div>
          {ld && <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-[var(--text-primary)]/30" /></div>}
           {failed && <button type="button" className="w-full" onClick={() => void doLoad(q, opts.length ? pg + 1 : 1, !!opts.length)}>
            Ошибка загрузки · Повторить
          </button>}
          {!failed && !ld && opts.length === 0 && <div className="px-3 py-4 text-center text-sm text-[var(--text-primary)]/40">{q ? 'Не найдено' : 'Нет данных'}</div>}
          {!ld && opts.map((o) => (
            <div data-selected={o.value === value} key={o.value} role="button" tabIndex={0} onClick={() => { selected.current = o; onChange(o.value); setSelLbl(o.label); setOpen(false); }}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm cursor-pointer ${o.value === value
                ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-medium'
                : o.isMe
                  ? 'bg-emerald-500/[0.06] hover:bg-emerald-500/[0.12] text-[var(--text-primary)]'
                  : 'hover:bg-[var(--hover-2)] text-[var(--text-primary)]'
                }`}>
              {o.dotColor && <span className={`w-2 h-2 rounded-full shrink-0 ${o.dotColor}`} />}
              {o.icon && <span className="shrink-0">{o.icon}</span>}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="block leading-snug" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {o.label}
                  </span>
                  {o.isMe && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">
                      Вы
                    </span>
                  )}
                </div>
                {o.sublabel && <span className="block text-xs text-[var(--text-primary)]/40 truncate mt-0.5">{o.sublabel}</span>}
              </div>
              {o.value === value && <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />}
            </div>
          ))}
          {!failed && !ld && more && (
            <div role="button" tabIndex={0} onClick={() => !ldMore && doLoad(q, pg + 1, true)}
              className="flex items-center justify-center gap-1.5 py-2 text-sm text-[var(--text-primary)]/50 hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)] rounded-lg cursor-pointer transition-colors">
              {ldMore ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronDown className="w-4 h-4" />} Ещё
            </div>
          )}
        </div>
      </div>,
      document.body,
    )
    : null;

  return (
    <div ref={tRef} className="relative w-full">
      <div data-control aria-expanded={open} aria-disabled={disabled} role="button" tabIndex={disabled ? -1 : 0}
        onKeyDown={event => {
          if (disabled) return;
          if (event.key === 'Escape') setOpen(false);
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (!open) setOpen(true);
            else dRef.current?.querySelector<HTMLElement>('[role="button"]')?.focus();
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            (event.target as HTMLElement).click();
          }
        }} onClick={() => !disabled && setOpen((v) => !v)}
        className={`w-full flex items-center gap-2 px-3 py-2.5 bg-[var(--hover-2)] border rounded-xl text-sm text-left select-none transition-all ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-[var(--hover-3)]'
          } ${open ? 'border-[var(--accent)]/50 ring-1 ring-[var(--accent-ring)]' : 'border-[var(--border-color)]'}`}>
        {LI && <LI className="w-4 h-4 text-[var(--text-primary)]/40 shrink-0" />}
        <span className={`flex-1 truncate ${selLbl ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-primary)]/40'}`}>
          {selLbl || placeholder || '—'}
        </span>
        {!disabled && value && (
          <span role="button" aria-label="Очистить выбор" tabIndex={0} onClick={(e) => { e.stopPropagation(); onChange(''); setSelLbl(''); setOpen(false); }}
            className="p-1 rounded text-[var(--text-primary)]/30 hover:text-[var(--text-primary)] hover:bg-[var(--hover-3)] shrink-0">
            <X className="w-3.5 h-3.5" />
          </span>
        )}
        <ChevronDown className={`w-4 h-4 text-[var(--text-primary)]/30 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </div>
      {dd}
    </div>
  );
}
