import { motion } from 'framer-motion';
import { Star } from 'lucide-react';

/* ==========================================================================
   RATING BAR
   ========================================================================== */
export function RatingBar({
  star,
  count,
  total,
}: {
  star: number;
  count: number;
  total: number;
}) {
  const percent =
    total > 0 ? (count / total) * 100 : 0;

  return (
    <div className="flex items-center gap-3">
      <span className="flex w-10 shrink-0 items-center justify-end gap-1 text-sm text-[var(--text-primary)]/65">
        {star}
        <Star className="h-3.5 w-3.5 fill-emerald-500 text-emerald-500" />
      </span>

      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--hover-3)]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.4 }}
          className="h-full rounded-full bg-emerald-500"
        />
      </div>

      <span className="w-8 shrink-0 text-right text-sm tabular-nums text-[var(--text-primary)]/45">
        {count}
      </span>
    </div>
  );
}
