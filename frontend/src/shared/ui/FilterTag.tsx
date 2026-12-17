import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export function FilterTag({ label, icon, colorClass, onRemove }: {
  label: string; icon?: ReactNode; colorClass?: string; onRemove: () => void;
}) {
  return (
    <button type="button" className={`desk-filter-tag ${colorClass || ''}`}
      aria-label={`Убрать фильтр: ${label}`} onClick={onRemove}>
      {icon}<span className="truncate max-w-[180px]">{label}</span><X size={15} />
    </button>
  );
}
