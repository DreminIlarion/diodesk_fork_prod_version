import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Preserve the view when returning to this history entry, but not on a new visit.
export function useEntryState<T>(name: string, initial: T) {
  const { key, pathname } = useLocation();
  const storageKey = 'desk-view:' + name;
  const [value, setValue] = useState<T>(() => {
    try {
      const entry = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      if (entry?.key === key && entry.pathname === pathname) return entry.value;
    } catch {
      /* Storage is optional. */
    }
    return initial;
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ key, pathname, value }));
    } catch {
      /* In-memory state still works. */
    }
  }, [key, pathname, storageKey, value]);
  return [value, setValue] as const;
}
