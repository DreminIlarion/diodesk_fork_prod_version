import { useMemo } from 'react';

/* ─────────────── оценка пароля ─────────────── */

export const calculatePasswordStrength = (password: string) => {
  let strength = 0;
  const checks = {
    length: password.length >= 8,
    hasLower: /[a-zа-яё]/.test(password),
    hasUpper: /[A-ZА-ЯЁ]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };

  if (checks.length) strength += 20;
  if (checks.hasLower) strength += 20;
  if (checks.hasUpper) strength += 20;
  if (checks.hasNumber) strength += 20;
  if (checks.hasSpecial) strength += 20;
  if (password.length >= 12) strength += 10;
  if (password.length >= 16) strength += 10;

  return { strength: Math.min(100, strength), checks };
};

/* ─────────────── компоненты ─────────────── */

export const PasswordStrengthIndicator = ({ password }: { password: string }) => {
  const { strength, checks } = useMemo(() => calculatePasswordStrength(password), [password]);

  const getStrengthLabel = () => {
    if (strength === 0) return { label: 'Нет пароля', color: 'var(--text-primary)/20' };
    if (strength < 40) return { label: 'Слабый', color: '#ef4444' };
    if (strength < 60) return { label: 'Средний', color: '#f59e0b' };
    if (strength < 80) return { label: 'Хороший', color: '#3b82f6' };
    return { label: 'Отличный', color: '#10b981' };
  };

  const { label, color } = getStrengthLabel();

  if (!password) return null;

  return (
    <div className="mt-3 space-y-3">
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-xs text-[var(--text-primary)]/60">Сложность пароля</span>
          <span className="text-xs font-medium" style={{ color }}>
            {label}
          </span>
        </div>
        <div className="h-1.5 bg-[var(--text-primary)]/5 rounded-full overflow-hidden">
          <div
            className="h-full transition-all duration-300 ease-out rounded-full"
            style={{ width: `${strength}%`, backgroundColor: color }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <RequirementItem met={checks.length} text="Минимум 8 символов" />
        <RequirementItem met={checks.hasNumber} text="Содержит цифры" />
        <RequirementItem met={checks.hasLower} text="Строчные буквы" />
        <RequirementItem met={checks.hasUpper} text="Заглавные буквы" />
      </div>
    </div>
  );
};

const RequirementItem = ({ met, text }: { met: boolean; text: string }) => (
  <div className="flex items-center gap-1.5">
    <div
      className={`w-1.5 h-1.5 rounded-full transition-colors ${
        met ? 'bg-[var(--success)]' : 'bg-[var(--text-primary)]/20'
      }`}
    />
    <span
      className={`transition-colors ${
        met ? 'text-[var(--success)]' : 'text-[var(--text-primary)]/40'
      }`}
    >
      {text}
    </span>
  </div>
);
