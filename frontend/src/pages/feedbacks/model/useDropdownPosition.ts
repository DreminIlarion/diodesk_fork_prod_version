import { useState, useEffect, type CSSProperties } from 'react';

/* ==========================================================================
   DROPDOWN POSITION
   ========================================================================== */
export function useDropdownPosition(
  triggerRef: React.RefObject<HTMLButtonElement | null>,
  open: boolean,
) {
  const [style, setStyle] = useState<CSSProperties>({});

  useEffect(() => {
    if (!open || !triggerRef.current) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;

      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      const openUp =
        spaceBelow < 320 &&
        spaceAbove > spaceBelow;

      setStyle({
        position: 'fixed',
        left: rect.left,
        width: rect.width,
        zIndex: 9999,
        maxHeight: Math.min(
          360,
          Math.max(160, openUp ? spaceAbove - 16 : spaceBelow - 16),
        ),
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + 6 }
          : { top: rect.bottom + 6 }),
      });
    };

    updatePosition();

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, triggerRef]);

  return style;
}
