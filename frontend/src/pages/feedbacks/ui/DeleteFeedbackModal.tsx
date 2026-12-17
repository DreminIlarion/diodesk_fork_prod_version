import { useState, useEffect } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { feedbacksApi } from '@/entities/api/client';
import type { Feedback } from '@/entities/api/client';
import { useToast } from '@/shared/ui/use-toast';
import { apiErr } from '../lib/helpers';

/* ==========================================================================
   DELETE MODAL
   ========================================================================== */
export function DeleteFeedbackModal({
  feedback,
  onClose,
  onDeleted,
}: {
  feedback: Feedback;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) onClose();
    };

    document.addEventListener('keydown', handler);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, deleting]);

  const confirm = async () => {
    setDeleting(true);

    try {
      await feedbacksApi.delete(feedback.id);

      toast({ variant: 'success', title: 'Отзыв удалён' });
      onDeleted();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: apiErr(error),
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !deleting && onClose()}
      />

      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl">
        <div className="p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10">
            <Trash2 className="h-5 w-5 text-red-400" />
          </div>

          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Удалить отзыв?
          </h3>

          <p className="mt-2 text-sm text-[var(--text-primary)]/50">
            Отзыв с оценкой {feedback.rating} из 5 будет удалён.
          </p>
        </div>

        <div className="flex gap-3 border-t border-[var(--border-color)] p-4">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="flex-1 rounded-xl bg-[var(--hover-2)] px-4 py-3 text-sm text-[var(--text-primary)]/70 disabled:opacity-50"
          >
            Отмена
          </button>

          <button
            type="button"
            onClick={confirm}
            disabled={deleting}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-medium text-red-400 hover:bg-red-500/25 disabled:opacity-50"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}

            Удалить
          </button>
        </div>
      </div>
    </div>
  );
}
