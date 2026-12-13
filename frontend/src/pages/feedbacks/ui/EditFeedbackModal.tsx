import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Loader2, X, Save } from 'lucide-react';
import { feedbacksApi } from '@/entities/api/client';
import type { Feedback, FeedbackUpdateInput } from '@/entities/api/client';
import { useToast } from '@/shared/ui/use-toast';
import { apiErr } from '../lib/helpers';
import { StarRating } from './StarRating';
import { INPUT_CLS } from '../model/config';

/* ==========================================================================
   EDIT MODAL
   ========================================================================== */
export function EditFeedbackModal({
  feedback,
  onClose,
  onUpdated,
}: {
  feedback: Feedback;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { toast } = useToast();

  const [rating, setRating] = useState(feedback.rating);
  const [comment, setComment] = useState(feedback.comment ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose();
    };

    document.addEventListener('keydown', handler);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, saving]);

  const submit = async () => {
    setSaving(true);

    try {
      const data: FeedbackUpdateInput = {};

      if (rating !== feedback.rating) {
        data.rating = rating;
      }

      const newComment = comment.trim();
      const oldComment = (feedback.comment || '').trim();

      if (newComment !== oldComment) {
        data.comment = newComment || undefined;
      }

      if (Object.keys(data).length > 0) {
        await feedbacksApi.update(feedback.id, data);
      }

      toast({ title: 'Отзыв обновлён' });
      onUpdated();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: apiErr(error),
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !saving && onClose()}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.15 }}
        className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-5">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Редактировать отзыв
          </h2>

          <button
            type="button"
            onClick={() => !saving && onClose()}
            className="rounded-xl p-2 text-[var(--text-primary)]/40 hover:bg-[var(--hover-2)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
          <div>
            <label className="mb-3 block text-sm font-medium text-[var(--text-primary)]/65">
              Оценка
            </label>

            <div className="flex flex-col items-center rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-6">
              <StarRating
                value={rating}
                onChange={setRating}
                size="xl"
                showLabel
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--text-primary)]/65">
              Комментарий
            </label>

            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={4}
              className={`${INPUT_CLS} resize-none`}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-color)] px-6 py-4">
          <button
            type="button"
            onClick={() => !saving && onClose()}
            disabled={saving}
            className="rounded-xl bg-[var(--hover-2)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)]/65 hover:bg-[var(--hover-3)] disabled:opacity-50"
          >
            Отмена
          </button>

          <button
            type="button"
            onClick={submit}
            disabled={!rating || saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-light)] disabled:opacity-40"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}

            Сохранить
          </button>
        </div>
      </motion.div>
    </div>
  );
}
