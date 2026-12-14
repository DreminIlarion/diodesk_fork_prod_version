import type { ElementType } from 'react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: ElementType;
  color?: string;
  bg?: string;
  description?: string;
  active?: boolean;
  onClick: () => void;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  color,
  bg,
  description,
  active,
  onClick,
}: StatCardProps) {
  return (
    <button type="button" className="section-stat" aria-pressed={active} onClick={onClick}>
      <span className={bg ?? 'bg-[var(--hover-2)]'}>
        <Icon size={20} className={color ?? 'text-[var(--text-secondary)]'} />
      </span>
      <strong>{value}</strong>
      <span>{label}</span>
      {description && <small>{description}</small>}
    </button>
  );
}
