import { Star } from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════════
   INLINE STAR RATING (для баннера)
   ═══════════════════════════════════════════════════════════════════ */
export function InlineStarRating({
  value,
  hovered,
  onChange,
  onHover,
  onLeave,
  size = 28,
  readonly = false,
}: {
  value: number;
  hovered?: number;
  onChange?: (v: number) => void;
  onHover?: (v: number) => void;
  onLeave?: () => void;
  size?: number;
  readonly?: boolean;
}) {
  const display = hovered || value;

  return (
    <div
      className="inline-flex items-center gap-0.5"
      onMouseLeave={() => onLeave?.()}
      style={{ height: size, lineHeight: 0 }}
    >
      {[1, 2, 3, 4, 5].map(star => {
        const isActive = star <= display;

        if (readonly) {
          return (
            <span
              key={star}
              className="flex items-center justify-center"
              style={{ width: size, height: size }}
            >
              <Star
                width={size}
                height={size}
                className={`transition-colors duration-150 ${isActive
                  ? 'text-emerald-500 fill-emerald-500'
                  : 'text-[var(--text-primary)]/10'
                  }`}
                style={{ display: 'block' }}
              />
            </span>
          );
        }

        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            onMouseEnter={() => onHover?.(star)}
            className="flex items-center justify-center transition-transform duration-100
                       hover:scale-110 active:scale-95 outline-none"
            style={{ width: size + 4, height: size + 4, lineHeight: 0 }}
          >
            <Star
              width={size}
              height={size}
              className={`transition-colors duration-150 ${isActive
                ? 'text-emerald-500 fill-emerald-500'
                : 'text-[var(--text-primary)]/15'
                }`}
              style={{ display: 'block' }}
            />
          </button>
        );
      })}
    </div>
  );
}
