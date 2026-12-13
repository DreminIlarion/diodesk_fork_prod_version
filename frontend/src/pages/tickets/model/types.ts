import type { ReactNode } from 'react';

export type TicketsViewMode = 'list' | 'board';

/* ═══ ИНТЕРФЕЙСЫ ═══ */
export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
  color?: string;
}

export interface FilterDropdownProps {
  label: string;
  icon?: ReactNode;
  options: DropdownOption[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  placeholder?: string;
  searchable?: boolean;
  loading?: boolean;
  multiple?: boolean;
}
