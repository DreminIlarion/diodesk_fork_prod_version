import { fmtHours } from '../lib/helpers';

export function HoursBadge({ color, label, hours }: { color: string; label: string; hours: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-2 h-2 rounded-full ${color}`} />
      <span className="text-[var(--text-primary)]/60">{label}:</span>
      <span className="text-[var(--text-primary)] font-semibold">{fmtHours(hours)}</span>
    </div>
  );
}
