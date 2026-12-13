export function StatCard({
  title,
  value,
  sub,
  icon,
  tone = 'default',
}: {
  title: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon: React.ReactNode;
  tone?:
  | 'default'
  | 'success'
  | 'danger'
  | 'warning';
}) {
  const iconClasses = {
    default:
      'bg-[var(--hover-2)] text-[var(--text-primary)]/45',

    success:
      'bg-emerald-500/10 text-emerald-500',

    danger:
      'bg-red-500/10 text-red-400',

    warning:
      'bg-amber-500/10 text-amber-500',
  };

  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[var(--text-primary)]/40">
            {title}
          </div>

          <div className="mt-2 text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {value}
          </div>

          {sub != null && (
            <div className="mt-1 text-xs text-[var(--text-primary)]/40">
              {sub}
            </div>
          )}
        </div>

        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconClasses[tone]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
