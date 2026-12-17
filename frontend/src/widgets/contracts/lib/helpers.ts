import { type ContractRateInput } from '../model/types';

export const parseContractRate = (value: unknown): number => {
  if (value === null || value === undefined || value === '') {
    return Number.NaN;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

export const isInvalidContractRate = (rate: ContractRateInput): boolean => {
  const raw: unknown = rate.rate;
  if (raw === null || raw === undefined || raw === '') return true;
  const amount = Number(raw);
  return !Number.isFinite(amount) || amount < 0;
};
