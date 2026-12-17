import type { KeyboardEvent } from 'react';

export function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>, send: () => void) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing ||
      event.nativeEvent.keyCode === 229 || event.defaultPrevented) return;
  event.preventDefault();
  if (!event.repeat) send();
}
