import { motion } from 'framer-motion';
import { StarRating } from './StarRating';
import { RATING_LABELS } from '../model/config';

/* ==========================================================================
   RATING BAR
   ========================================================================== */
export function RatingBar({
  star,
  count,
  total,
  selected, onSelect,
}: {
  star: number;
  count: number;
  total: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const percent =
    total > 0 ? (count / total) * 100 : 0;

  return (
    <button type="button" aria-pressed={selected} onClick={onSelect}
      aria-label={RATING_LABELS[star] + ', оценка ' + star + ', отзывов ' + count}
      className="group flex w-full items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-[var(--hover-2)] aria-pressed:bg-emerald-500/15 aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-emerald-500/50">
      <StarRating value={star} readonly size="sm" />
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--hover-3)]">
        <motion.span initial={{ width: 0 }} animate={{ width: percent + '%' }}
          transition={{ duration: 0.4 }} className="block h-full rounded-full bg-emerald-500" />
      </span>
      <span className="min-w-6 text-right text-sm tabular-nums">{count}</span>
    </button>
  );
}
