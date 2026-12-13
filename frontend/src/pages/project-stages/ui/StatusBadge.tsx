import { type EffectiveStatus } from '../model/types';
import { STATUS } from '../model/config';

export function StatusBadge({ status, small = false }: { status: EffectiveStatus; small?: boolean }) {
  const cfg = STATUS[status];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg border font-medium whitespace-nowrap ${cfg.bg} ${cfg.text} ${cfg.border} ${small ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'}`}>
      <Icon className={small ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {cfg.label}
    </span>
  );
}
