import { Server, Globe, Smartphone, Code, Monitor, Cpu, HelpCircle } from 'lucide-react';

export const CATEGORIES = [
  { value: 'ERP', label: 'ERP', icon: Server, color: 'text-[var(--warning)]', bg: 'bg-orange-500/10' },
  { value: 'WEB', label: 'Веб', icon: Globe, color: 'text-[var(--info)]', bg: 'bg-blue-500/10' },
  { value: 'MOBILE', label: 'Мобильное ПО', icon: Smartphone, color: 'text-[var(--success)]', bg: 'bg-[var(--success)]/8' },
  { value: 'API', label: 'API', icon: Code, color: 'text-violet-800 dark:text-violet-400', bg: 'bg-violet-500/10' },
  { value: 'DESKTOP', label: 'Настольное ПО', icon: Monitor, color: 'text-[var(--info)]', bg: 'bg-cyan-500/10' },
  { value: 'HARDWARE', label: 'Оборудование', icon: Cpu, color: 'text-amber-800 dark:text-amber-400', bg: 'bg-amber-500/10' },
  { value: 'OTHER', label: 'Прочее', icon: HelpCircle, color: 'text-[var(--text-primary)]/50', bg: 'bg-[var(--hover-2)]' },
] as const;

export const STATUSES = [
  { value: 'active', label: 'Активный', dot: 'bg-emerald-400', color: 'text-[var(--success)]' },
  { value: 'beta', label: 'Бета', dot: 'bg-blue-400', color: 'text-[var(--info)]' },
  { value: 'deprecated', label: 'Устаревший', dot: 'bg-[var(--hover-1)]', color: 'text-[var(--text-primary)]/40' },
] as const;

export const catMeta = (v: string) => CATEGORIES.find(c => c.value === v);
export const statusMeta = (v: string) => STATUSES.find(s => s.value === v);
export const statusLabel = (v: string) => statusMeta(v)?.label ?? v;
