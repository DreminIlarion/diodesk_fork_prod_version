import { type ContractRateInput } from '../model/types';

export const parseContractRate = (value: unknown): number => {
  if (value === null || value === undefined || value === '') {
    return Number.NaN;
  }
  const parsed = Number(String(value).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

export const isInvalidContractRate = (rate: ContractRateInput): boolean => {
  const raw: unknown = rate.rate;
  if (raw === null || raw === undefined || String(raw).trim() === '') return true;
  const amount = parseContractRate(raw);
  return !Number.isFinite(amount) || amount < 0;
};
