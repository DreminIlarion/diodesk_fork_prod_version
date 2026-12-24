import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

// Portal menus must follow the trigger inside scrollable forms and stay inside the viewport.
export function useDropdownPosition(
  trigger: RefObject<HTMLElement | null>, open: boolean, wide: boolean | number = false,
) {
  const [style, setStyle] = useState<CSSProperties>({position:'fixed', visibility:'hidden'});
  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const element = trigger.current;
    function position() {
      const rect = element.getBoundingClientRect();
      const width = Math.min(typeof wide === 'number' ? wide : Math.max(rect.width, wide ? 380 : 0), window.innerWidth - 24);
      const above = rect.top;
      const below = window.innerHeight - rect.bottom;
      const height = typeof wide === "number" ? 380 : 360;
      const up = below < height - 20 && above > below;
      setStyle({
        position: 'fixed', zIndex: 9999, width,
        left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
        maxHeight: Math.min(height, Math.max(0, (up ? above : below) - 18)),
        ...(up ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
      });
    }
    const onScroll = (event: Event) => {
      if (!(event.target instanceof Element) || event.target.contains(element)) position();
    };
    const observer = new ResizeObserver(position);
    observer.observe(element);
    position();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, trigger, wide]);
  return style;
}
