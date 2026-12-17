import type { KeyboardEvent } from 'react';

export function handleOptionKey(event: KeyboardEvent<HTMLDivElement>, close: () => void) {
  const target = event.target as HTMLElement;
  if (event.key === 'Escape') {
    event.stopPropagation();
    close();
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') && target.matches('[role="button"]')) {
    event.preventDefault();
    target.click();
    return;
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const options = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="button"],button:not(:disabled)'));
  const current = options.indexOf(target);
  const next = event.key === 'ArrowDown' ? current + 1 : current <= 0 ? options.length - 1 : current - 1;
  options[next % options.length]?.focus();
}
