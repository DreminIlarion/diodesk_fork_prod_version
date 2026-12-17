import { ProfilePhoto } from '@/shared/ui/ProfilePhoto';
import { type UsersMap } from '../model/types';
import { getInitials } from '../lib/helpers';

export function AssigneeAvatars({ ids = [], users, max = 3 }: {
  ids?: string[]; users: UsersMap; max?: number;
}) {
  if (!ids.length) return <span className="text-xs text-[var(--text-muted)]">Не назначены</span>;
  return (
    <div className="flex items-center gap-2" title={ids.map(id => users[id]?.full_name ?? id).join(', ')}>
      <div className="flex -space-x-2">
        {ids.slice(0, max).map(id => (
          <div key={id} className="relative w-8 h-8 rounded-full border-2 border-[var(--bg-card)] bg-[var(--accent)] flex items-center justify-center text-[10px] font-bold text-white">
            <ProfilePhoto src={users[id]?.avatar_url}>{getInitials(users[id]?.full_name)}</ProfilePhoto>
          </div>
        ))}
        {ids.length > max && (
          <div className="relative w-8 h-8 rounded-full border-2 border-[var(--bg-card)] bg-[var(--hover-3)] flex items-center justify-center text-[10px] font-bold text-[var(--text-primary)]">
            +{ids.length - max}
          </div>
        )}
      </div>
      <span className="text-xs text-[var(--text-muted)]">{ids.length}</span>
    </div>
  );
}
