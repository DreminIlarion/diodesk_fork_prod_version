import { taskOptionGroups } from '../lib/taskOptionGroups';
import { useTaskPages } from '@/entities/task/useTaskPages';
import { handleOptionKey } from '../lib/optionKeys';
import { useState, useEffect, useRef } from 'react';
import React from 'react';
import { createPortal } from 'react-dom';
import { Search, X, Check, ChevronDown } from 'lucide-react';
import { type DDOpt } from '../model/types';
import { useDDPos } from '../lib/dropdownPosition';

export function SelectDD({ value, onChange, options, placeholder, icon: LI, searchable, disabled, stageProject }: {
  stageProject?: string;
  value: string; onChange: (v: string) => void; options: DDOpt[];
  placeholder?: string; icon?: React.ComponentType<{ className?: string }>;
  searchable?: boolean; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const board = useTaskPages({type:'project',project_id:stageProject || ''},{size:20},
    !!stageProject && open,true);
  const counts = React.useMemo(()=>{
    if (!stageProject || !board.data || board.hasNextPage || board.isError) return null;
    const result = new Map<string,number>();
    const seen = new Set<string>();
    for (const page of board.data.pages) for (const col of page.columns) for (const task of col.tasks.items) {
      if (!task.stage_id || seen.has(task.id)) continue;
      seen.add(task.id);
      result.set(task.stage_id,(result.get(task.stage_id)??0)+1);
    }
    return result;
  },[stageProject,board.data,board.hasNextPage,board.isError]);
  const [q, setQ] = useState('');
  const tRef = useRef<HTMLDivElement>(null);
  const dRef = useRef<HTMLDivElement>(null);
  const iRef = useRef<HTMLInputElement>(null);
  const pos = useDDPos(tRef, open);
  const sel = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (!tRef.current?.contains(e.target as Node) && !dRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  useEffect(() => {
    if (open && searchable) setTimeout(() => iRef.current?.focus({preventScroll:true}), 50);
    if (!open) setQ('');
  }, [open, searchable]);

  const fl = q
    ? options.filter((o) =>
      o.label.toLowerCase().includes(q.toLowerCase()) ||
      (o.sublabel || '').toLowerCase().includes(q.toLowerCase()),
    )
    : options;
  const {ordered,split} = taskOptionGroups(fl,counts);

  const dd = open
    ? createPortal(
      <div data-menu="portal" onKeyDown={event => handleOptionKey(event, () => {
        setOpen(false);
        tRef.current?.querySelector<HTMLElement>('[data-control]')?.focus({preventScroll:true});
      })} ref={dRef} style={pos} className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-xl overflow-hidden">
        {searchable && (
          <div className="p-2 border-b border-[var(--border-color)]">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-primary)]/30" />
              <input ref={iRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск..."
                className="w-full pl-8 pr-3 py-2 bg-[var(--hover-1)] border border-[var(--border-color)] rounded-lg text-sm text-[var(--text-primary)] placeholder-[var(--text-primary)]/40 focus:outline-none" />
            </div>
          </div>
        )}
        <div className="overflow-y-auto max-h-[240px] p-1">
          <div data-selected={!value} role="button" tabIndex={0} onClick={() => { onChange(''); setOpen(false); }}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer ${!value ? 'bg-[var(--accent)]/10' : 'hover:bg-[var(--hover-2)]'} text-[var(--text-primary)]/60`}>
            <span>—</span><span className="flex-1">Не выбрано</span>
            {!value && <Check className="w-4 h-4 text-[var(--accent)]" />}
          </div>
          {fl.length === 0 && q && <div className="px-3 py-4 text-center text-sm text-[var(--text-primary)]/40">Не найдено</div>}
          {ordered.map((o,index) => (
            <React.Fragment key={o.value}>
            {split>0 && index===split && <div className="mt-1 border-t border-[var(--border-color)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)]">Без задач</div>}
            <div data-selected={o.value === value} key={o.value} role="button" tabIndex={0} onClick={() => { onChange(o.value); setOpen(false); }}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer ${o.value === value ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-medium' : 'hover:bg-[var(--hover-2)] text-[var(--text-primary)]'}`}>
              {o.dotColor && <span className={`w-2 h-2 rounded-full shrink-0 ${o.dotColor}`} />}
              {o.icon && <span className="shrink-0">{o.icon}</span>}
              <div className="flex-1 min-w-0">
                <span className="block truncate">{o.label}</span>
                <span className="block text-xs text-[var(--text-secondary)]">
                  {o.sublabel}
                  {stageProject && <strong title="Все доступные задачи этапа без фильтров">
                    {' · '}{counts ? (counts.has(o.value) ? 'Задач: '+counts.get(o.value) : 'Нет задач') : board.isError ? 'Нет данных' : 'Считаем…'}
                  </strong>}
                </span>
              </div>
              {o.value === value && <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />}
            </div>
            </React.Fragment>
          ))}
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
            else dRef.current?.querySelector<HTMLElement>('[role="button"]')?.focus({preventScroll:true});
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            (event.target as HTMLElement).click();
          }
        }} onClick={() => !disabled && setOpen((v) => !v)}
        className={`w-full flex items-center gap-2 px-3 py-2.5 bg-[var(--hover-2)] border rounded-xl text-sm text-left select-none transition-all ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-[var(--hover-3)]'
          } ${open ? 'border-[var(--accent)]/50 ring-1 ring-[var(--accent-ring)]' : 'border-[var(--border-color)]'}`}>
        {LI && <LI className="w-4 h-4 text-[var(--text-primary)]/40 shrink-0" />}
        <span className={`flex-1 truncate ${sel ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-primary)]/40'}`}>
          {sel ? sel.label : placeholder || '—'}
        </span>
        {!disabled && sel && value && (
          <span role="button" aria-label="Очистить выбор" tabIndex={0} onClick={(e) => { e.stopPropagation(); onChange(''); setOpen(false); }}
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
