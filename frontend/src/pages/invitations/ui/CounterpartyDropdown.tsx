import { useState, useRef } from 'react';
import { Building2, Search, X, ChevronDown } from 'lucide-react';
import type { Counterparty } from '@/entities/types';

import { searchKey } from '../lib/helpers';

export function CounterpartyDropdown({ value, onChange, counterparties }: {
  value: string; onChange: (v: string) => void; counterparties: Counterparty[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = counterparties.find(c => c.id === value);
  const search = searchKey(query);
  const filtered = counterparties.filter(c =>
    [c.name, c.inn, c.legal_name].some(value => value && searchKey(value).includes(search)));
  function close() {
    setOpen(false);
    setQuery('');
    trigger.current?.focus();
  }
  return <div className="iv-picker" onKeyDown={e => {
    if (open && e.key === 'Escape') { e.preventDefault(); close(); }
  }}>
    <div className="iv-input">
      <button ref={trigger} type="button" aria-expanded={open} onClick={() => open ? close() : setOpen(true)}>
        <Building2 size={18}/><span>{selected?.name ?? 'Выберите компанию'}</span><ChevronDown size={16}/>
      </button>
      {value && <button type="button" aria-label="Очистить контрагента" onClick={() => { onChange(''); close(); }}><X size={15}/></button>}
    </div>
    {open && <div className="iv-options">
      <div className="iv-input"><Search size={16}/>
        <input autoFocus aria-label="Поиск контрагента" value={query} placeholder="Название или ИНН"
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === 'ArrowDown') {
              e.preventDefault();
              e.currentTarget.parentElement?.nextElementSibling?.querySelector('button')?.focus();
            }
          }}/>
      </div>
      <div>{filtered.map(c => <button key={c.id} type="button" aria-pressed={c.id === value}
        onClick={() => { onChange(c.id); close(); }}>
        <span>{c.name}</span><small>ИНН {c.inn}</small>
      </button>)}
      {!filtered.length && <p>Компания не найдена</p>}</div>
    </div>}
  </div>;
}
