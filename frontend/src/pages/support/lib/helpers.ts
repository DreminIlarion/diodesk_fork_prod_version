import type { Counterparty } from '@/entities/types';

// =============================================================================
// Helpers
// =============================================================================
export const getCounterpartyName = (cp: Counterparty) =>
  cp.name || cp.legal_name || cp.inn || 'Без названия';

export const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} Б`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} КБ`;
  }

  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
};
