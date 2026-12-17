import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star } from 'lucide-react';
import { RATING_LABELS } from '../model/config';

/* ==========================================================================
   STAR RATING
   ========================================================================== */
export function StarRating({
  value,
  onChange,
  size = 'md',
  readonly = false,
  showLabel = false,
}: {
  value: number;
  onChange?: (value: number) => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  readonly?: boolean;
  showLabel?: boolean;
}) {
  const [hovered, setHovered] = useState(0);

  const display = readonly
    ? value
    : hovered || value;

  const sizes = {
    sm: 19,
    md: 23,
    lg: 29,
    xl: 36,
  };

  const px = sizes[size];
  const label = RATING_LABELS[display] || 'Выберите оценку';

  return (
    <span className="feedback-stars inline-flex flex-col items-center">
      <span
        className="inline-flex items-center gap-1"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= display;

          if (readonly) {
            return (
              <span
                key={star}
                className="flex items-center justify-center"
                style={{ width: px, height: px }}
              >
                <Star
                  width={px}
                  height={px}
                  className={
                    active
                      ? 'fill-emerald-500 text-emerald-500'
                      : 'text-[var(--text-primary)]/15'
                  }
                />
              </span>
            );
          }

          return (
            <button
              key={star}
              type="button"
              aria-pressed={value === star}
              aria-label={`Оценка ${star}`}
              onClick={() => onChange?.(star)}
              onMouseEnter={() => setHovered(star)}
              className="flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
              style={{
                width: size === "xl" ? "min(11vw, 41px)" : px + 5,
                height: px + 5,
              }}
            >
              <Star
                width={px}
                height={px}
                className={`transition-colors ${
                  active
                    ? 'fill-emerald-500 text-emerald-500'
                    : 'text-[var(--text-primary)]/15'
                }`}
              />
            </button>
          );
        })}
      </span>

      {showLabel && (
        <span className="mt-2 h-6" aria-live="polite">
          <AnimatePresence mode="wait">
            {label && (
              <motion.span
                key={label}
                style={{ color: display ? 'var(--rating-active, var(--color-emerald-500, #10b981))' : 'var(--text-muted)' }}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-base font-medium"
              >
                {label}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      )}
    </span>
  );
}
