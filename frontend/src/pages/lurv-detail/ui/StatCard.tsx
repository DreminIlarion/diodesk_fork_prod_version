// ═══════════════════════════════════════════════════════════════════════════
// СУБ-КОМПОНЕНТЫ
// ═══════════════════════════════════════════════════════════════════════════
export function StatCard({
  icon: Icon, label, value, suffix, color, subtitle, highlight,
}: { icon: any; label: string; value: string; suffix?: string; color: string; subtitle?: string; highlight?: boolean }) {
  return (
    <div className={`bg-[var(--hover-2)] rounded-2xl border p-5 transition-all ${highlight ? 'border-[var(--accent)]/30 ring-2 ring-[var(--accent)]/10' : 'border-[var(--border-color)]'
      }`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl bg-[var(--hover-1)] flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <p className="text-l uppercase tracking-widest text-[var(--text-primary)]/40 mb-2">{label}</p>
      <p className="text-3xl font-bold text-[var(--text-primary)]">
        {value}<span className="text-base font-normal text-[var(--text-primary)]/40 ml-1">{suffix}</span>
      </p>
      {subtitle && <p className={`text-l mt-1.5 ${highlight ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]/40'}`}>{subtitle}</p>}
    </div>
  );
}
