import { useEffect } from 'react';
import { Loader2, ArrowRight, ArrowDown } from 'lucide-react';
import type { TaskStatus } from '@/entities/types';
import { type TaskViewItem } from '../model/types';
import { CM, ST_LABEL } from '../model/config';

export function ConfirmModal({
  task,
  from,
  to,
  loading,
  onClose,
  onOk,
}: {
  task: TaskViewItem;
  from: TaskStatus;
  to: TaskStatus;
  loading: boolean;
  onClose: () => void;
  onOk: () => Promise<void>;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose, loading]);

  const fromMeta = CM[from];
  const toMeta = CM[to];

  const FromIcon = fromMeta.icon;
  const ToIcon = toMeta.icon;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={() => !loading && onClose()}
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        className="
          relative
          w-full max-w-[500px]
          overflow-hidden
          rounded-2xl
          border border-[var(--border-color)]
          bg-[var(--bg-card)]
          shadow-2xl
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-6">
          <h2
            id="confirm-modal-title"
            className="
              text-xl
              font-semibold
              tracking-tight
              text-[var(--text-primary)]
            "
          >
            Переместить задачу?
          </h2>

          <p className="mt-1.5 text-base text-[var(--text-primary)]/55">
            Статус задачи будет изменён.
          </p>
        </div>

        {/* Content */}
        <div className="px-6 pb-6 pt-5">
          {/* Task */}
          <div className="mb-5">
            <div className="text-sm font-mono text-[var(--text-primary)]/45">
              #{task.number}
            </div>

            <div className="mt-1.5 text-base font-medium leading-6 text-[var(--text-primary)]">
              {task.title}
            </div>
          </div>

          {/* Status transition */}
          <div
            className="
              rounded-2xl
              border border-[var(--border-color)]
              bg-[var(--hover-1)]
              p-4
            "
          >
            {/* From */}
            <div className="flex items-center gap-3">
              <span
                className={`
                  flex h-11 w-11
                  shrink-0
                  items-center justify-center
                  rounded-xl
                  border
                  bg-[var(--bg-card)]
                  ${fromMeta.brd}
                `}
              >
                <FromIcon
                  className={`h-5 w-5 ${fromMeta.tc}`}
                />
              </span>

              <div className="min-w-0">
                <div className="mb-0.5 text-sm text-[var(--text-primary)]/40">
                  Текущий статус
                </div>

                <div
                  className="
                    text-base
                    font-medium
                    leading-6
                    break-words
                    text-[var(--text-primary)]/70
                  "
                >
                  {ST_LABEL[from]}
                </div>
              </div>
            </div>

            {/* Transition line */}
            <div className="ml-[21px] my-2 flex h-7 items-center">
              <div className="h-full w-px bg-[var(--border-color)]" />

              <div
                className="
                  -ml-[14px]
                  flex h-7 w-7
                  items-center justify-center
                  rounded-full
                  border border-[var(--border-color)]
                  bg-[var(--bg-card)]
                "
              >
                <ArrowDown
                  className="
                    h-3.5 w-3.5
                    text-[var(--text-primary)]/40
                  "
                />
              </div>
            </div>

            {/* To */}
            <div className="flex items-center gap-3">
              <span
                className={`
                  flex h-11 w-11
                  shrink-0
                  items-center justify-center
                  rounded-xl
                  border
                  bg-[var(--bg-card)]
                  ${toMeta.brd}
                `}
              >
                <ToIcon
                  className={`h-5 w-5 ${toMeta.tc}`}
                />
              </span>

              <div className="min-w-0">
                <div className="mb-0.5 text-sm text-[var(--text-primary)]/40">
                  Новый статус
                </div>

                <div
                  className="
                    text-base
                    font-semibold
                    leading-6
                    break-words
                    text-[var(--text-primary)]
                  "
                >
                  {ST_LABEL[to]}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="
            grid grid-cols-2 gap-3
            border-t border-[var(--border-color)]
            bg-[var(--hover-1)]
            px-6 py-4
          "
        >
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="
              flex h-11
              items-center justify-center
              rounded-xl
              border border-[var(--border-color)]
              bg-[var(--hover-2)]
              px-5
              text-base font-medium
              text-[var(--text-primary)]/75
              transition-colors
              hover:bg-[var(--hover-3)]
              hover:text-[var(--text-primary)]
              disabled:pointer-events-none
              disabled:opacity-50
            "
          >
            Отмена
          </button>

          <button
            type="button"
            onClick={onOk}
            disabled={loading}
            className="
              flex h-11
              items-center justify-center gap-2
              rounded-xl
              bg-[var(--accent)]
              px-5
              text-base font-medium
              text-white
              transition-colors
              hover:bg-[var(--accent)]/90
              disabled:pointer-events-none
              disabled:opacity-50
            "
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Перемещение...
              </>
            ) : (
              <>
                <ArrowRight className="h-5 w-5" />
                Переместить
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
