import { useEffect, useState } from 'react';
import { projectsApi } from '@/entities/api/client';
import type { KeyAvailabilityResponse } from '@/entities/types';

export function useProjectKey(name: string) {
  const [manual, setManual] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ name: string; key: string }>();
  const [check, setCheck] = useState<{ key: string; result: KeyAvailabilityResponse | null }>();
  const automatic = manual === null && name.length >= 3;
  const generating = automatic && suggestion?.name !== name;
  const key = manual ?? (automatic && suggestion?.name === name ? suggestion.key : '');
  const valid = /^[A-Z][A-Z0-9]{1,9}$/.test(key);

  useEffect(() => {
    if (!automatic) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const response = await projectsApi.getKeySuggestion(name);
        if (active) setSuggestion({ name, key: response.key.toUpperCase() });
      } catch {
        if (active) setSuggestion({ name, key: '' });
      }
    }, 500);
    return () => { active = false; clearTimeout(timer); };
  }, [name, automatic]);

  useEffect(() => {
    if (!valid) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const result = await projectsApi.checkKeyAvailability(key);
        if (active) setCheck({ key, result });
      } catch {
        if (active) setCheck({ key, result: null });
      }
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [key, valid]);

  const result = check?.key === key ? check.result : undefined;
  const checking = valid && result === undefined;
  const error = key && !valid ? 'Начните с латинской буквы. Допустимы 2–10 букв и цифр.'
    : result?.available === false ? 'Этот ключ уже занят' : '';
  return {
    key, error, checking, generating, manual: manual !== null,
    setManual, suggestions: result?.suggestions ?? [],
    ready: valid && !checking && !error,
    hint: generating ? 'Подбираем ключ…' : checking ? 'Проверяем ключ…' : error ||
      (result?.available ? 'Ключ свободен' : result === null ? 'Проверим ключ при создании'
        : automatic ? 'Введите ключ вручную' : 'От 2 до 10 латинских букв и цифр'),
  };
}
