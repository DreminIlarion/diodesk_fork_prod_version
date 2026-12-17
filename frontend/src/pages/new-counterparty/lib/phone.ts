import { useState, useCallback } from 'react';

/* ═══════════════════════════════════════════════════════════════════
   PHONE
   ═══════════════════════════════════════════════════════════════════ */
export function formatPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');

  if (digits.startsWith('8')) {
    digits = '7' + digits.slice(1);
  }

  if (digits.length > 0 && !digits.startsWith('7')) {
    digits = '7' + digits;
  }

  digits = digits.slice(0, 11);

  if (digits.length === 0) return '';
  if (digits.length <= 1) return '+7';
  if (digits.length <= 4) return `+7 (${digits.slice(1)}`;
  if (digits.length <= 7) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4)}`;
  }
  if (digits.length <= 9) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }

  return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}

export function getPhoneDigits(formatted: string): string {
  const digits = formatted.replace(/\D/g, '');

  if (digits.startsWith('8')) {
    return '7' + digits.slice(1);
  }

  return digits;
}

export function isPhoneComplete(formatted: string): boolean {
  return getPhoneDigits(formatted).length === 11;
}

export function isPhoneValid(formatted: string): boolean {
  if (!formatted || formatted === '+7') return true;
  return isPhoneComplete(formatted);
}

export function usePhoneMask(initial = '') {
  const [display, setDisplay] = useState(() =>
    formatPhoneInput(initial),
  );

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setDisplay(formatPhoneInput(event.target.value));
    },
    [],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (
        event.key === 'Backspace' &&
        display.length > 0
      ) {
        event.preventDefault();

        const digits = getPhoneDigits(display);

        setDisplay(
          formatPhoneInput(digits.slice(0, -1)),
        );
      }
    },
    [display],
  );

  const rawValue = display
    ? '+' + getPhoneDigits(display)
    : '';

  const isEmpty =
    getPhoneDigits(display).length <= 1;

  return {
    display,
    setDisplay,
    handleChange,
    handleKeyDown,
    rawValue,
    isComplete: isPhoneComplete(display),
    isEmpty,
  };
}
