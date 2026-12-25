import type { ContractRate as ContractRateInput } from '@/entities/types';
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES, ATTRIBUTE_LABELS } from '../model/config';

// ─── Phone mask ───────────────────────────────────────────────────────────────
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  let d = digits;

  if (d.startsWith('8')) d = '7' + d.slice(1);
  if (!d.startsWith('7')) d = '7' + d;

  d = d.slice(0, 11);

  let out = '+7';

  if (d.length > 1) out += ' (' + d.slice(1, 4);
  if (d.length >= 4) out += ') ' + d.slice(4, 7);
  if (d.length >= 7) out += '-' + d.slice(7, 9);
  if (d.length >= 9) out += '-' + d.slice(9, 11);

  return out;
}

export function phoneToApi(formatted: string): string {
  const digits = formatted.replace(/\D/g, '');

  if (!digits) return '';

  if (digits.startsWith('7')) {
    return '8' + digits.slice(1);
  }

  return digits;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
export function getInitials(name?: string | null): string {
  if (!name) return '?';

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
}

export const shouldShowKpp = (type?: string) =>
  type === 'Юридическое лицо' ||
  type === 'Обособленное подразделение';

export const catMeta = (v: string) =>
  PRODUCT_CATEGORIES.find(c => c.value === v);

export const statusMeta = (v: string) =>
  PRODUCT_STATUSES.find(s => s.value === v);

export const statusLabel = (v: string) =>
  statusMeta(v)?.label ?? v;

export const statusDot = (s: string) =>
  statusMeta(s)?.dot ?? 'bg-[var(--hover-1)]';

export const getAttrLabel = (k: string) =>
  ATTRIBUTE_LABELS[k] || k.replace(/_/g, ' ');

export const formatAttrValue = (v: any): string => {
  if (v === true) return 'Да';
  if (v === false) return 'Нет';
  if (Array.isArray(v)) return v.join(', ');

  return String(v);
};

export const parseContractRate = (value: unknown): number => {
  if (value === null || value === undefined || value === '') {
    return Number.NaN;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

export const isInvalidContractRate = (rate: ContractRateInput): boolean => {
  const raw: unknown = rate.rate;

  if (raw === null || raw === undefined || raw === '') {
    return true;
  }

  const amount = Number(raw);
  return !Number.isFinite(amount) || amount < 0;
};
