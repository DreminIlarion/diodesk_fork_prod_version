import { LABEL_CLASS } from '../model/config';

/* ═══════════════════════════════════════════════════════════════════
   FIELD
   ═══════════════════════════════════════════════════════════════════ */
export function FormField({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className={LABEL_CLASS}>
        {label}

        {required && (
          <span className="ml-1 text-[var(--accent)]">
            *
          </span>
        )}
      </label>

      {children}
    </div>
  );
}
