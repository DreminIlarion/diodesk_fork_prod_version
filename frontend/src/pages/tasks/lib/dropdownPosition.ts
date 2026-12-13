import { useState, useEffect } from 'react';
import React from 'react';

export function useDDPos(ref: React.RefObject<HTMLDivElement | null>, open: boolean, wide?: boolean) {
  const [s, setS] = useState<React.CSSProperties>({});
  useEffect(() => {
    if (!open || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const up = window.innerHeight - r.bottom < 300;
    setS({
      position: 'fixed',
      left: Math.max(8, r.left),
      width: wide ? Math.max(r.width, 380) : r.width,
      zIndex: 9999,
      ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
    });
  }, [open, wide, ref]);
  return s;
}
