import { useLayoutEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDropdownPosition } from '@/shared/hooks/useDropdownPosition';
import './date-field.css';

const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString('ru', { month: 'long' }));
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-');

interface Props {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (date: string) => void;
}

export function DateField({ label, value, min, max, onChange }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'days' | 'months' | 'years'>('days');
  const [cursor, setCursor] = useState(() => new Date());
  const style = useDropdownPosition(trigger, open, 326);
  const today = iso(new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstYear = year - year % 12;
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const blocked = (day: string) => !!((min && day < min) || (max && day > max));

  useLayoutEffect(() => {
    if (!open) return;
    const el = popup.current!;
    el.showModal();
    el.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
    return () => el.close();
  }, [open]);

  function choose(date: string) {
    onChange(date);
    setOpen(false);
  }
  function jump(y: number, m: number) {
    const day = Math.min(cursor.getDate(), new Date(y, m+1, 0).getDate());
    setCursor(new Date(y, m, day));
  }
  function move(step: number) {
    if (mode === 'days') jump(year, month + step);
    else jump(year + step * (mode === 'years' ? 12 : 1), month);
  }

  const display = value ? value.split('-').reverse().join('.') : 'дд.мм.гггг';
  return <>
    <button ref={trigger} type="button" className="date-trigger" data-control
      aria-label={label + ', ' + display} aria-expanded={open} aria-haspopup="dialog"
      onClick={() => {
        const start = value || today;
        const date = min && start < min ? min : max && start > max ? max : start;
        setCursor(new Date(date + 'T12:00:00'));
        setMode('days');
        setOpen(true);
      }}>
      <span className={value ? '' : 'text-[var(--text-muted)]'}>{display}</span>
      <CalendarDays size={17} aria-hidden />
    </button>
    {open && <dialog ref={popup} aria-label={label} className="date-panel" style={style}
      onCancel={e => { e.preventDefault(); setOpen(false); }}
      onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
      onKeyDown={e => {
        e.stopPropagation();
        const delta: Record<string, number> = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7 };
        if (mode !== 'days' || !delta[e.key] || !(e.target as HTMLElement).closest('.date-days')) return;
        e.preventDefault();
        const next = new Date(year, month, cursor.getDate() + delta[e.key]);
        if (blocked(iso(next))) return;
        setCursor(next);
        requestAnimationFrame(() => popup.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus());
      }}>
      <div>
        <header>
          <button type="button" aria-label="Назад" onClick={() => move(-1)}><ChevronLeft size={18}/></button>
          <div aria-live="polite">
            {mode === 'days' && <button type="button" onClick={() => setMode('months')}>{months[month]}</button>}
            <button type="button" onClick={() => setMode(mode === 'years' ? 'days' : 'years')}>
              {mode === 'years' ? firstYear + ' – ' + (firstYear + 11) : year}
            </button>
          </div>
          <button type="button" aria-label="Вперёд" onClick={() => move(1)}><ChevronRight size={18}/></button>
        </header>
        {mode === 'days' ? <div className="date-days" key={year+'-'+month}>
          {['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d => <span key={d}>{d}</span>)}
          {Array.from({ length: 42 }, (_, i) => {
            const day = new Date(year, month, i-offset+1);
            const key = iso(day);
            return <button type="button" key={key} disabled={blocked(key)}
              tabIndex={key === iso(cursor) ? 0 : -1}
              aria-label={day.toLocaleDateString('ru', { dateStyle:'long' })}
              aria-current={key === today ? 'date' : undefined}
              data-outside={day.getMonth() !== month} aria-pressed={key === value}
              onClick={() => choose(key)}>{day.getDate()}</button>;
          })}
        </div> : <div className="date-choices" key={mode + year}>
          {months.map((name,i) => <button key={i} type="button"
            aria-pressed={mode === 'months' ? i === month : firstYear+i === year}
            onClick={() => {
              if (mode === 'months') { jump(year,i); setMode('days'); }
              else { jump(firstYear+i,month); setMode('months'); }
            }}>{mode === 'months' ? name : firstYear+i}</button>)}
        </div>}
        <footer>
          <button type="button" disabled={!value} onClick={() => choose('')}>Очистить</button>
          <button type="button" disabled={blocked(today)} onClick={() => choose(today)}>Сегодня</button>
        </footer>
      </div>
    </dialog>}
  </>;
}
