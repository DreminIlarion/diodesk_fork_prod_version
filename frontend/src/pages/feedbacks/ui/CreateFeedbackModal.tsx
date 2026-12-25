import { displayText } from '@/shared/lib/displayText';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Loader2, X, Check } from 'lucide-react';
import { feedbacksApi } from '@/entities/api/client';
import { useToast } from '@/shared/ui/use-toast';
import { apiErr } from '../lib/helpers';
import { TicketSelect } from './TicketSelect';
import { StarRating } from './StarRating';
import { INPUT_CLS } from '../model/config';

/* ==========================================================================
   CREATE MODAL
   ========================================================================== */
export function CreateFeedbackModal({
  presetTicketId,
  presetTicketLabel,
  onClose,
  onCreated,
}: {
  presetTicketId?: string;
  presetTicketLabel?: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { toast } = useToast();

  const [ticketId, setTicketId] = useState(presetTicketId ?? '');
  const [ticketLabel, setTicketLabel] = useState(presetTicketLabel ?? '');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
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
    if (!ticketId || !rating) return;

    setSaving(true);

    try {
      await feedbacksApi.create({
        ticket_id: ticketId,
        rating,
        comment: comment.trim(),
      });

      toast({
        variant: 'success',
        title: 'Отзыв отправлен',
        description: `Оценка: ${rating} из 5`,
      });

      onCreated();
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
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.15 }}
        className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-4 sm:px-6 py-4">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Оставить отзыв
            </h2>

            <p className="mt-1 text-sm text-[var(--text-primary)]/40">
              Выберите закрытую заявку и оцените работу команды.
            </p>
          </div>

          <button
            type="button"
            onClick={() => !saving && onClose()}
            aria-label="Закрыть" className="rounded-xl p-2 text-[var(--text-primary)]/40 hover:bg-[var(--hover-2)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--text-primary)]/85">
              Заявка <span className="text-[var(--accent)]">*</span>
            </label>

            <TicketSelect
              value={ticketId}
              label={ticketLabel}
              onChange={(id, label) => {
                setTicketId(id);
                setTicketLabel(label);
              }}
              disabled={!!presetTicketId}
              placeholder="Выберите закрытую заявку"
            />
          </div>

          <div className="flex flex-col items-center rounded-2xl bg-emerald-500/[0.06] py-4 ring-1 ring-inset ring-emerald-500/20">
            <p className="mb-3 text-base font-semibold text-[var(--text-primary)]">Как вы оцениваете работу?</p>
            <StarRating value={rating} onChange={setRating} size="xl" showLabel />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--text-primary)]/85">
              Комментарий
            </label>

            <textarea
              value={comment}
              onChange={(event) => setComment(displayText(event.target.value))}
              rows={3}
              placeholder="Что понравилось или что можно улучшить?"
              className={`${INPUT_CLS} resize-none`}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-color)] px-4 sm:px-6 py-4">
          <button
            type="button"
            onClick={() => !saving && onClose()}
            disabled={saving}
            className="rounded-xl bg-[var(--hover-2)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)]/85 hover:bg-[var(--hover-3)] disabled:opacity-50"
          >
            Отмена
          </button>

          <ActionButton
            type="button"
            onClick={submit}
            disabled={!ticketId || !rating || saving}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}

            Отправить
          </ActionButton>
        </div>
      </motion.div>
    </div>
  );
}
