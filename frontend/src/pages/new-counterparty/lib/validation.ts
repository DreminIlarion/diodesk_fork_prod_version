import type { CounterpartyType, ContactPersonInput } from '@/entities/types';
import { type BranchFormData, type FieldError } from '../model/types';

/* ═══════════════════════════════════════════════════════════════════
   EMAIL
   ═══════════════════════════════════════════════════════════════════ */
export function isEmailValid(email: string): boolean {
  if (!email) return true;

  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(
    email.trim(),
  );
}

function collectAllEmails(
  companyEmail: string,
  contactPersons: ContactPersonInput[],
  includeContacts: boolean,
  branches: BranchFormData[],
  includeBranches: boolean,
): { email: string; source: string }[] {
  const all: { email: string; source: string }[] =
    [];

  if (companyEmail.trim()) {
    all.push({
      email: companyEmail.trim().toLowerCase(),
      source: 'Компания',
    });
  }

  if (includeContacts) {
    contactPersons.forEach((contact, index) => {
      if (contact.email?.trim()) {
        all.push({
          email: contact.email
            .trim()
            .toLowerCase(),
          source: `Контакт #${index + 1}`,
        });
      }
    });
  }

  if (includeBranches) {
    branches.forEach((branch, index) => {
      if (branch.email.trim()) {
        all.push({
          email: branch.email
            .trim()
            .toLowerCase(),
          source: `Подразделение #${index + 1}`,
        });
      }
    });
  }

  return all;
}

export function findDuplicateEmails(
  companyEmail: string,
  contactPersons: ContactPersonInput[],
  includeContacts: boolean,
  branches: BranchFormData[],
  includeBranches: boolean,
) {
  const all = collectAllEmails(
    companyEmail,
    contactPersons,
    includeContacts,
    branches,
    includeBranches,
  );

  const grouped = new Map<string, string[]>();

  all.forEach(({ email, source }) => {
    if (!grouped.has(email)) {
      grouped.set(email, []);
    }

    grouped.get(email)!.push(source);
  });

  return Array.from(grouped.entries())
    .filter(([, sources]) => sources.length > 1)
    .map(([email, sources]) => ({
      email,
      sources,
    }));
}

/* ═══════════════════════════════════════════════════════════════════
   VALIDATION
   ═══════════════════════════════════════════════════════════════════ */
export function validateInn(
  inn: string,
  type: CounterpartyType,
): { valid: boolean; message: string } {
  if (!inn) {
    return { valid: false, message: '' };
  }

  if (!/^\d+$/.test(inn)) {
    return {
      valid: false,
      message: 'ИНН должен содержать только цифры',
    };
  }

  const length =
    type === 'Юридическое лицо' ? 10 : 12;

  if (inn.length !== length) {
    return {
      valid: false,
      message: `ИНН: ${inn.length}/${length} цифр`,
    };
  }

  return { valid: true, message: '' };
}

export function validateKpp(kpp: string) {
  if (!kpp) {
    return { valid: false, message: '' };
  }

  if (!/^\d{9}$/.test(kpp)) {
    return {
      valid: false,
      message: `КПП: ${kpp.length}/9 цифр`,
    };
  }

  return { valid: true, message: '' };
}

export function validateOkpo(okpo: string) {
  if (!okpo) {
    return { valid: true, message: '' };
  }

  if (!/^\d+$/.test(okpo)) {
    return {
      valid: false,
      message: 'ОКПО должен содержать только цифры',
    };
  }

  if (
    okpo.length !== 8 &&
    okpo.length !== 10
  ) {
    return {
      valid: false,
      message: 'ОКПО должен содержать 8 или 10 цифр',
    };
  }

  return { valid: true, message: '' };
}

export function parseBackendErrors(err: any): {
  general: string;
  fields: FieldError[];
} {
  const data = err?.response?.data;
  const status = err?.response?.status;

  if (!data) {
    return {
      general: 'Произошла неизвестная ошибка',
      fields: [],
    };
  }

  const detail = data.detail;

  if (status === 422 && Array.isArray(detail)) {
    const fields = detail.map((error: any) => {
      const loc = error.loc || [];

      return {
        field:
          loc
            .filter((part: any) => part !== 'body')
            .join('.') || 'unknown',
        message:
          error.msg || JSON.stringify(error),
      };
    });

    return {
      general:
        'Проверьте правильность заполнения полей',
      fields,
    };
  }

  if (typeof detail === 'string') {
    return {
      general: detail,
      fields: [],
    };
  }

  return {
    general:
      typeof detail === 'object'
        ? JSON.stringify(detail)
        : 'Ошибка создания контрагента',
    fields: [],
  };
}
