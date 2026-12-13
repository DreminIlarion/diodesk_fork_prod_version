export function SectionCard({ title, description, icon: Icon, action, children, className = '' }: {
  title: string; description?: string; icon?: React.ElementType;
  action?: React.ReactNode; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] overflow-hidden ${className}`}>
      <div className="flex items-center justify-between gap-3 px-6 py-5 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-3 min-w-0">
          {Icon && (
            <div className="w-10 h-10 rounded-xl bg-[var(--hover-2)] flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-[var(--text-secondary)]" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--text-primary)]">{title}</h2>
            {description && <p className="mt-1 text-xs text-[var(--text-muted)]">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
