import { useNavigate } from 'react-router-dom';
import { Building2, ArrowRight } from 'lucide-react';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';

export function CounterpartyFilter({
  value,
  options,
  onChange,
  onClear,
  placeholder = 'Все контрагенты',
}: {
  value: string;
  options: { id: string; name: string }[];
  onChange: (id: string) => void;
  onClear: () => void;
  placeholder?: string;
}) {
  const navigate = useNavigate();
  const selected = options.find(option => option.id === value);

  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <FilterDropdown label="Контрагент" icon={<Building2 size={17} />} searchable
          options={options.map(option => ({ value: option.id, label: option.name }))}
          value={value} onChange={id => id ? onChange(id) : onClear()} placeholder={placeholder} />
      </div>
      {selected && (
        <button
          type="button"
          onClick={() => navigate(`/counterparties/${selected.id}`)}
          title="Перейти к контрагенту"
          className="flex h-[44px] w-[44px] shrink-0 items-center justify-center
                     rounded-xl border border-[var(--border-color)]
                     bg-[var(--hover-1)] text-[var(--text-primary)]/60
                     transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--accent)]"
        >
          <ArrowRight size={18} />
        </button>
      )}
    </div>
  );
}
