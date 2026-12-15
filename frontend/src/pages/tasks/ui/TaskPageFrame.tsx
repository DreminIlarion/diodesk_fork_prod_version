import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';

interface Props {
  detail?: boolean;
  boardSearch?: string;
  boardKey?: string;
  backAction?: { label: string; onClick: () => void };
  number?: string;
  error: string;
  loading: boolean;
  onRetry: () => void;
  children: ReactNode;
}

export function TaskPageFrame({ detail, boardSearch, boardKey, backAction, number, error, loading, onRetry, children }: Props) {
  const backClass = 'inline-flex items-center gap-2 font-semibold hover:text-[var(--text-primary)]';
  return (
    <div className={detail ? "pd-page task-detail" : "mx-auto max-w-[1440px] px-1 pb-12 text-[var(--text-primary)] md:px-5"}>
      {(!detail || error || loading) && <nav className="flex items-center gap-3 py-4 text-sm text-[var(--text-secondary)]">
        {backAction ? (
          <button type="button" className={backClass} onClick={backAction.onClick}>
            <ArrowLeft className="size-4" /> {backAction.label}
          </button>
        ) : (
          <Link to={{ pathname: '/tasks', search: boardSearch }} state={{ restoreBoardKey: boardKey }} className={backClass}>
            <ArrowLeft className="size-4" /> Задачи
          </Link>
        )}
        {number && <><span aria-hidden>/</span><span className="truncate font-mono text-xs">#{number}</span></>}
      </nav>}
      {error ? (
        <div role="alert" className="space-y-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
          <h1 className="text-xl font-bold">Не удалось загрузить задачу</h1>
          <p>{error}</p>
          <button type="button" className="font-semibold underline" onClick={onRetry}>Повторить</button>
        </div>
      ) : loading ? (
        <div role="status" className="flex items-center justify-center gap-2 py-24">
          <Loader2 className="size-5 animate-spin" /> Загрузка задачи…
        </div>
      ) : children}
    </div>
  );
}
