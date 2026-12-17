import { COUNTERPARTY_TYPE_LABELS } from '../model/config';

export const normalizeCounterpartyType = (raw?: string | null): string => {
  if (!raw) return '';
  return COUNTERPARTY_TYPE_LABELS[raw] ?? raw;
};

/* ──────────────
   HELPERS
   ────────────── */
export function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
