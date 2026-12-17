import { Check } from 'lucide-react';

export function SuccessHint({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <p className="mt-1.5 text-xs text-emerald-400 flex items-center gap-1.5">
      <Check className="w-3.5 h-3.5 shrink-0" />
      {children}
    </p>
  );
}
