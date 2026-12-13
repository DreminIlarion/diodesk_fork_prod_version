/* ═══════════════════════════════════════════════════════════════════
   SECTION HEADER
   ═══════════════════════════════════════════════════════════════════ */
export function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
}) {
  return (
    <div className="px-6 py-5 border-b border-[var(--border-color)]">
      <div className="flex items-center gap-3">
        <div
          className="
            w-10 h-10
            rounded-xl
            bg-[var(--hover-2)]
            flex items-center justify-center
            shrink-0
          "
        >
          <Icon className="w-5 h-5 text-[var(--text-primary)]/50" />
        </div>

        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            {title}
          </h2>

          {description && (
            <p className="mt-0.5 text-sm text-[var(--text-primary)]/40">
              {description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
