export function EmptyState({ icon: Icon, title, description, action }: {
  icon: React.ElementType; title: string; description?: string; action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="w-14 h-14 rounded-2xl bg-[var(--hover-2)] flex items-center justify-center">
        <Icon className="w-7 h-7 text-[var(--text-disabled)]" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--text-muted)]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
