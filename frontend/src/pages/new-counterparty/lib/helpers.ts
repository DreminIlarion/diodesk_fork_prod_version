import type { ContactPersonInput } from '@/entities/types';
import { ENVIRONMENTS } from '../model/config';
import { type BranchFormData } from '../model/types';

/* ═══════════════════════════════════════════════════════════════════
   SMALL UI
   ═══════════════════════════════════════════════════════════════════ */
export const inputCls = (error = false) => `
  w-full px-4 py-3.5
  text-base
  bg-[var(--hover-2)]
  border rounded-xl
  text-[var(--text-primary)]
  placeholder-[var(--text-muted)]
  focus:outline-none
  focus:ring-2
  transition-all
  ${error
    ? 'border-red-500/60 focus:border-red-500 focus:ring-red-500/10'
    : 'border-[var(--border-color)] focus:border-[var(--accent)]/40 focus:ring-[var(--accent-ring)]'
  }
`;

export function envLabel(value: string) {
  return (
    ENVIRONMENTS.find(
      (item) => item.value === value,
    )?.label ?? value
  );
}

export function emptyContactPerson(): ContactPersonInput {
  return {
    first_name: '',
    last_name: '',
    middle_name: '',
    phone: '',
    email: '',
    position: '',
    extension: '',
    messengers: {
      telegram: '',
      vk: '',
    },
  };
}

export function emptyBranch(): BranchFormData {
  return {
    name: '',
    legal_name: '',
    kpp: '',
    okpo: '',
    phone: '',
    email: '',
    address: '',
  };
}
