import { type ContractRateInput } from './types';

// ─── Константы ────────────────────────────────────────────────────────────────
export const CONTRACT_TYPES = [
  'ИТС',
  'Сопровождение',
  'Сервис',
  'Проект',
  'Внутренние работы',
  'Аутстаффинг',
] as const;

export const CONTRACT_PERIODS = ['Месяц', 'Квартал', 'Полугодие', 'Год'] as const;

export const CONTRACT_STATUSES = [
  'Договор оформлен и подписан',
  'Подписан заказчиком, есть скан копия',
  'Расторгнут',
  'Черновик',
] as const;

export const CONTRACT_RATES_TYPES = [
  'Фиксированная',
  'До превышения',
  'После превышения',
] as const;

export const CONTRACT_RATES_MEASUREMENT = ['Часы', 'Дни'] as const;

export const EMPTY_RATE: ContractRateInput = {
  type_rate: 'Фиксированная',
  rate: 0,
  unit_measurement_rate: 'Часы',
  hours_subscription: null,
  hours_its: null,
};

export const CONTRACT_RATE_VALIDATION_ERROR =
  'Размер каждой добавленной ставки должен быть числом не меньше 0.';
