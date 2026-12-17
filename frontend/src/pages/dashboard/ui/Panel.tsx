import { type PropsWithChildren } from 'react';

/* ==========================================================================
   PANEL
   ========================================================================== */
export const Panel = ({
  children,
  className = '',
}: PropsWithChildren<{
  className?: string;
}>) => {
  return (
    <section
      className={[
        'desk-surface overflow-hidden rounded-2xl border border-[var(--border-color)] shadow-sm',
        className,
      ].join(' ')}
    >
      {children}
    </section>
  );
};
