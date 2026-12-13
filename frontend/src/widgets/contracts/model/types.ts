// ─── Типы ─────────────────────────────────────────────────────────────────────
export interface ContractRateInput {
  type_rate: string;
  rate: number;
  unit_measurement_rate: string;
  hours_subscription: number | null;
  hours_its: number | null;
}
