import type { ReactNode } from 'react';
import { STATUS_OPTIONS, ROLE_OPTIONS } from './config';

export type ProjectStatus = typeof STATUS_OPTIONS[number]['value'];

export type ProjectRole = typeof ROLE_OPTIONS[number]['value'];

/* ═══ FILTER DROPDOWN ═══ */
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
