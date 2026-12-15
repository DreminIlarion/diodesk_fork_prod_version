import { Server, Globe, Smartphone, Monitor, Cpu, Code, HelpCircle } from 'lucide-react';
import { type ProductForm } from './types';

/* ═══════════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════════ */
export const PRODUCT_CATEGORIES = [
  {
    value: 'ERP',
    label: 'ERP-система',
    description: 'Корпоративные системы',
    icon: Server,
  },
  {
    value: 'WEB',
    label: 'Веб-приложение',
    description: 'Сайты и веб-сервисы',
    icon: Globe,
  },
  {
    value: 'MOBILE',
    label: 'Мобильное приложение',
    description: 'Приложения для смартфонов',
    icon: Smartphone,
  },
  {
    value: 'API',
    label: 'API / Сервис',
    description: 'Интеграции и API',
    icon: Code,
  },
  {
    value: 'DESKTOP',
    label: 'Десктоп-приложение',
    description: 'Программы для компьютеров',
    icon: Monitor,
  },
  {
    value: 'HARDWARE',
    label: 'Оборудование',
    description: 'Серверы и устройства',
    icon: Cpu,
  },
  {
    value: 'OTHER',
    label: 'Прочее',
    description: 'Другие продукты',
    icon: HelpCircle,
  },
] as const;

export const PRODUCT_STATUSES = [
  {
    value: 'active',
    label: 'Активный',
  },
  {
    value: 'beta',
    label: 'Бета',
  },
  {
    value: 'deprecated',
    label: 'Устаревший',
  },
] as const;

export { ATTRIBUTE_LABELS } from '@/entities/product/attributeLabels';

export const EMPTY_FORM: ProductForm = {
  name: '',
  vendor: '',
  category: '',
  description: '',
  version: '',
  status: 'active',
  attributes: {},
};

/* ═══════════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════════ */
export const INPUT_CLASS = `
  w-full
  px-4 py-3.5
  rounded-xl
  border border-[var(--border-color)]
  bg-[var(--hover-2)]
  text-base
  text-[var(--text-primary)]
  placeholder:text-[var(--text-primary)]/30
  focus:outline-none
  focus:border-[var(--accent)]/40
  focus:ring-2
  focus:ring-[var(--accent-ring)]
  transition-all
`;

export const LABEL_CLASS = `
  block
  mb-2
  text-sm
  font-medium
  text-[var(--text-primary)]/70
`;
