import { Building2, User, Briefcase } from 'lucide-react';
import type { CounterpartyType } from '@/entities/types';

export const labelCls =
  'block text-sm font-medium text-[var(--text-primary)]/65 mb-2';

/* ═══════════════════════════════════════════════════════════════════
   DATA
   ═══════════════════════════════════════════════════════════════════ */
export const COUNTERPARTY_TYPES: {
  value: CounterpartyType;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
    {
      value: 'Юридическое лицо',
      label: 'Юридическое лицо',
      desc: 'ИНН 10 цифр, КПП обязателен',
      icon: <Building2 className="w-5 h-5" />,
    },
    {
      value: 'Физическое лицо',
      label: 'Физическое лицо',
      desc: 'ИНН 12 цифр',
      icon: <User className="w-5 h-5" />,
    },
    {
      value:
        'Индивидуальный предприниматель',
      label: 'ИП',
      desc: 'ИНН 12 цифр',
      icon: <Briefcase className="w-5 h-5" />,
    },
  ];

export const ENVIRONMENTS = [
  {
    value: 'production',
    label: 'Продакшн',
  },
  {
    value: 'staging',
    label: 'Стенд',
  },
  {
    value: 'testing',
    label: 'Тестирование',
  },
  {
    value: 'development',
    label: 'Разработка',
  },
] as const;
