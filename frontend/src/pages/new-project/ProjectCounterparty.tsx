import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { counterpartiesApi } from '@/entities/api/client';
import type { Counterparty } from '@/entities/types';
import { collectPages } from '@/shared/lib/pagination';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';

interface Props {
  initialId: string;
  value: string;
  onChange: (id: string) => void;
}

export function ProjectCounterparty({ initialId, value, onChange }: Props) {
  const [list, setList] = useState<Counterparty[]>([]);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    const load = initialId
      ? counterpartiesApi.getById(initialId).then(cp => [cp])
      : collectPages((page, size) => counterpartiesApi.getAll(page, size)).then(res => res.items);
    load.then(items => {
      if (!active) return;
      setList(items);
      if (initialId) onChange(items[0].id);
    }).catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [initialId, retry, onChange]);

  const options = list.map(cp => ({
    value: cp.id, label: cp.name || cp.legal_name || cp.inn || 'Без названия',
    sublabel: [cp.inn && 'ИНН ' + cp.inn, cp.legal_name !== cp.name && cp.legal_name].filter(Boolean).join(' · '),
  }));
  const current = options[0];
  return (
    <div className="np-company">
      <h2>Контрагент</h2>
      {loading ? <p role="status">Загружаем данные…</p> : failed ? (
        <p role="alert">Не удалось загрузить данные. <button type="button" onClick={() => setRetry(n => n + 1)}>Повторить</button></p>
      ) : initialId && current ? (
        <div className="np-identity"><Building2 size={20}/><div><strong>{current.label}</strong>
          {current.sublabel && <small>{current.sublabel}</small>}</div></div>
      ) : (
        <FilterDropdown label="Выберите контрагента" placeholder="Без выбора" searchable
          icon={<Building2 size={17}/>} options={options} value={value} onChange={onChange}/>
      )}
    </div>
  );
}
