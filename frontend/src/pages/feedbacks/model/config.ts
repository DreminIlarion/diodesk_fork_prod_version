/* ==========================================================================
   CONSTANTS
   ========================================================================== */
export const RATING_LABELS: Record<number, string> = {
  1: 'Очень плохо',
  2: 'Плохо',
  3: 'Нормально',
  4: 'Хорошо',
  5: 'Отлично',
};

export const INPUT_CLS = `
  w-full
  px-4 py-3
  rounded-xl
  border border-[var(--border-color)]
  bg-[var(--hover-2)]
  text-base text-[var(--text-primary)]
  placeholder:text-[var(--text-primary)]/30
  focus:outline-none
  focus:border-[var(--accent)]/40
  focus:ring-2
  focus:ring-[var(--accent-ring)]
  transition-all
`;
