import { type EffectiveStatus } from '../model/types';
import { STATUS } from '../model/config';

export function StatusBadge({ status, small = false }: { status: EffectiveStatus; small?: boolean }) {
  const cfg = STATUS[status];
  const Icon = cfg.icon;
  return (
    <span className="st-badge" data-status={status}>
      <Icon size={small ? 14 : 16}/>
      {cfg.label}
    </span>
  );
}
