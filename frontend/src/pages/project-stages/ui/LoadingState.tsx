import { Loader2 } from 'lucide-react';

export function LoadingState() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
      <Loader2 className="w-9 h-9 animate-spin text-[var(--accent)]" />
      <p className="text-sm text-[var(--text-muted)]">Загрузка этапов...</p>
    </div>
  );
}
