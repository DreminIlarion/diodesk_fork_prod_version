import { getInitials } from '../lib/helpers';

export function Avatar({
  name,
  size = 'md',
}: {
  name?: string | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const cls = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  }[size];

  return (
    <div
      className={`${cls} rounded-full person-fallback flex items-center justify-center font-bold flex-shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
