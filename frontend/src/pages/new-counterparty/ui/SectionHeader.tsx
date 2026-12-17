export function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="px-6 py-5 border-b border-[var(--border-color)]">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-[var(--hover-2)] flex items-center justify-center text-[var(--text-primary)]/45">
          {icon}
        </div>

        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {title}
          </h2>

          {description && (
            <p className="mt-0.5 text-xs text-[var(--text-primary)]/35">
              {description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
