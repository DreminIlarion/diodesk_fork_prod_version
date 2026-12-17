import { Building2, User, Briefcase } from 'lucide-react';

/* ──────────────
   CONSTANTS
   ────────────── */
export const TYPE_OPTIONS = [
  {
    value: 'Юридическое лицо',
    label: 'Юридическое лицо',
    icon: <Building2 className="w-4 h-4 text-[var(--text-primary)]/40" />,
  },
  {
    value: 'Физическое лицо',
    label: 'Физическое лицо',
    icon: <User className="w-4 h-4 text-[var(--text-primary)]/40" />,
  },
  {
    value: 'Индивидуальный предприниматель',
    label: 'ИП',
    icon: <Briefcase className="w-4 h-4 text-[var(--text-primary)]/40" />,
  },
] as const;

// БД хранит UPPER_SNAKE, а фильтр/иконки — русские строки.
// Приводим оба варианта к одному ключу.
export const COUNTERPARTY_TYPE_LABELS: Record<string, string> = {
  // как хранится в БД (enum name)
  LEGAL_ENTITY: 'Юридическое лицо',
  FOREIGN_LEGAL_ENTITY: 'Иностранное юридическое лицо',
  INDIVIDUAL: 'Физическое лицо',
  INDIVIDUAL_ENTREPRENEUR: 'Индивидуальный предприниматель',
  BRANCH: 'Обособленное подразделение',
  // как отдаёт API (enum value — русские строки)
  'Юридическое лицо': 'Юридическое лицо',
  'Иностранное юридическое лицо': 'Иностранное юридическое лицо',
  'Физическое лицо': 'Физическое лицо',
  'Индивидуальный предприниматель': 'Индивидуальный предприниматель',
  'Обособленное подразделение': 'Обособленное подразделение',
};
