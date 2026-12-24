import type { ContractRate as ContractRateInput } from '@/entities/types';
import { Server, Globe, Smartphone, Monitor, Cpu, Code, HelpCircle } from 'lucide-react';

export const inputCls = `
  w-full px-4 py-3
  bg-[var(--hover-2)]
  border border-[var(--border-color)]
  rounded-xl
  text-[var(--text-primary)] text-base
  placeholder-white/25
  focus:outline-none
  focus:border-[var(--accent)]/30
  focus:ring-2
  focus:ring-[var(--accent-ring)]
  transition-all
`;

export const inputWithIconCls = `
  w-full pl-10 pr-4 py-3
  bg-[var(--hover-2)]
  border border-[var(--border-color)]
  rounded-xl
  text-[var(--text-primary)] text-base
  placeholder-white/25
  focus:outline-none
  focus:border-[var(--accent)]/30
  focus:ring-2
  focus:ring-[var(--accent-ring)]
  transition-all
`;

// ─── Продукты: константы ──────────────────────────────────────────────────────
export const PRODUCT_CATEGORIES = [
  {
    value: 'ERP',
    label: 'ERP',
    icon: Server,
    color: 'text-[var(--warning)]',
    bg: 'bg-orange-500/10',
  },
  {
    value: 'WEB',
    label: 'Web',
    icon: Globe,
    color: 'text-[var(--info)]',
    bg: 'bg-blue-500/10',
  },
  {
    value: 'MOBILE',
    label: 'Mobile',
    icon: Smartphone,
    color: 'text-[var(--success)]',
    bg: 'bg-[var(--success)]/8',
  },
  {
    value: 'API',
    label: 'API',
    icon: Code,
    color: 'text-[var(--info)]',
    bg: 'bg-violet-500/10',
  },
  {
    value: 'DESKTOP',
    label: 'Desktop',
    icon: Monitor,
    color: 'text-[var(--info)]',
    bg: 'bg-cyan-500/10',
  },
  {
    value: 'HARDWARE',
    label: 'Hardware',
    icon: Cpu,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    value: 'OTHER',
    label: 'Прочее',
    icon: HelpCircle,
    color: 'text-[var(--text-primary)]/50',
    bg: 'bg-[var(--hover-2)]',
  },
] as const;

export const ENVIRONMENTS = [
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'testing', label: 'Testing' },
  { value: 'development', label: 'Development' },
] as const;

export const PRODUCT_STATUSES = [
  {
    value: 'active',
    label: 'Активный',
    dot: 'bg-emerald-400',
    color: 'text-emerald-400',
  },
  {
    value: 'beta',
    label: 'Бета',
    dot: 'bg-blue-400',
    color: 'text-[var(--info)]',
  },
  {
    value: 'deprecated',
    label: 'Устаревший',
    dot: 'bg-[var(--hover-1)]',
    color: 'text-[var(--text-primary)]/40',
  },
] as const;

export const ATTRIBUTE_LABELS: Record<string, string> = {
  license_type: 'Лицензия',
  environment: 'Среда',
  db_connection_ref: 'БД',
  modules_enabled: 'Модули',
  max_concurrent_users: 'Макс. пользователей',
  base_url: 'URL',
  admin_url: 'Админ',
  hosting_provider: 'Хостинг',
  tech_stack: 'Стек',
  ssl_expiry_date: 'SSL до',
  cdn_enabled: 'CDN',
  platform: 'Платформа',
  auth_method: 'Авторизация',
};

export const TICKET_STATUS_LABELS: Record<string, string> = {
  new: 'Новый',
  pending_approval: 'На согласовании',
  open: 'Открыт',
  in_progress: 'В работе',
  waiting: 'Ожидает ответа',
  paused: 'На паузе',
  resolved: 'Решён',
  closed: 'Закрыт',
  reopened: 'Переоткрыт',
  rejected: 'Отклонён',
  canceled: 'Отменён',
  cancelled: 'Отменён',
};

export const TICKET_PRIORITY_LABELS: Record<string, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
  critical: 'Критический',
};

// ─── Вкладка договоров ────────────────────────────────────────────────────────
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

export { PROJECT_STATUS_LABELS } from '@/entities/project/status';
