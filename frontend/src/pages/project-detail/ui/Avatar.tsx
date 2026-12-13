import { getInitials } from '../lib/helpers';

export function Avatar({
  name,
  size = 'md',
}: {
  name?: string | null;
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
      {getInitials(name)}
    </div>
  );
}
