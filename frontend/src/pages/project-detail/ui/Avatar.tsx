import { ProfilePhoto } from '@/shared/ui/ProfilePhoto';
import { getInitials } from '../lib/helpers';

export function Avatar({
  name, src,
  size = 'md',
}: {
  name?: string | null; src?: string | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  };

  return (
    <div
      className={`${sizes[size]} rounded-xl bg-[var(--accent)] flex items-center justify-center font-semibold text-white shrink-0 select-none`}
    >
      <ProfilePhoto src={src}>{getInitials(name)}</ProfilePhoto>
    </div>
  );
}
