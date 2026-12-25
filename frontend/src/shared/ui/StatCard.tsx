import type { ElementType } from 'react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: ElementType;
  status?: string;
  description?: string;
  active?: boolean;
  onClick: () => void;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  status,
  description,
  active,
  onClick,
}: StatCardProps) {
  return (
    <button type="button" className="section-stat" data-status={status} aria-pressed={active} onClick={onClick}>
      <span><Icon size={21}/></span>
      <strong>{value}</strong>
      <span>{label}</span>
      {description && <small>{description}</small>}
    </button>
  );
}
