import { Loader2, X, Star, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import { InlineStarRating } from './InlineStarRating';
import { FEEDBACK_RATING_LABELS } from '../model/config';

export function TicketFeedback({ model }: { model: ReturnType<typeof useTicketDetailModel> }) {
  const {
    showFeedbackForm, setShowFeedbackForm, setFeedbackRating, setFeedbackComment,
    setFeedbackHovered, feedbackRating, feedbackHovered, feedbackComment,
    savingFeedback, handleSubmitFeedback, setFeedbackBannerState
  } = model;

  return (
    <AnimatePresence mode="wait">
      {showFeedbackForm ? (
        <motion.div
          key="feedback-form"
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] overflow-hidden"
        >
          {/* Шапка */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-emerald-500/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                <Star className="w-4.5 h-4.5 text-emerald-500" />
              </div>
              <div>
                <p className="text-l font-semibold text-[var(--text-primary)]">
                  Оцените работу по заявке
                </p>
                <p className="text-sm text-[var(--text-primary)]/35 mt-0.5">
                  Ваш отзыв поможет нам стать лучше
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setShowFeedbackForm(false);
                setFeedbackRating(0);
                setFeedbackComment('');
                setFeedbackHovered(0);
              }}
              className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/25
                       hover:text-[var(--text-primary)]/55 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Тело */}
          <div className="px-6 py-5 space-y-5">
            {/* Звёзды по центру + подпись */}
            <div className="flex flex-col items-center gap-2">
              <InlineStarRating
                value={feedbackRating}
                hovered={feedbackHovered}
                onChange={setFeedbackRating}
                onHover={setFeedbackHovered}
                onLeave={() => setFeedbackHovered(0)}
                size={36}
              />
              <div className="h-5 flex items-center">
                <AnimatePresence mode="wait">
                  {(feedbackHovered || feedbackRating) > 0 && (
                    <motion.span
                      key={feedbackHovered || feedbackRating}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="text-sm font-medium text-emerald-500/70"
                    >
                      {
                        FEEDBACK_RATING_LABELS[
                        (feedbackHovered || feedbackRating) as keyof typeof FEEDBACK_RATING_LABELS
                        ]
                      }
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Комментарий */}
            <textarea
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
              placeholder="Расскажите подробнее..."
              rows={3}
              className="w-full px-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                       text-sm text-[var(--text-primary)] placeholder-[var(--text-primary)]/20
                       focus:outline-none focus:border-emerald-500/30 focus:ring-2 focus:ring-emerald-500/10
                       resize-none transition-all"
            />

            {/* Кнопки */}
            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => {
                  setShowFeedbackForm(false);
                  setFeedbackRating(0);
                  setFeedbackComment('');
                }}
                className="px-5 py-2.5 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)]
                         text-[var(--text-primary)]/50 text-sm font-medium transition-colors"
              >
                Отмена
              </button>
              <button
                disabled={!feedbackRating || savingFeedback}
                onClick={handleSubmitFeedback}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl
                         bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold
                         disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                {savingFeedback ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                Отправить отзыв
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        /* Компактный баннер */
        <motion.div
          key="feedback-prompt"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.04] px-5 py-4"
        >
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                <Star className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-l font-semibold text-[var(--text-primary)]">
                  Как вам обслуживание?
                </p>
                <p className="text-sm text-[var(--text-primary)]/35 mt-0.5">
                  Заявка закрыта — оцените качество работы
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 flex-shrink-0">
              <button
                onClick={() => setShowFeedbackForm(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl
                         bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold
                         transition-colors"
              >
                <Star className="w-4 h-4" />
                Оценить
              </button>
              <button
                onClick={() => setFeedbackBannerState('hidden')}
                className="p-2.5 rounded-xl hover:bg-[var(--hover-2)]
                         text-[var(--text-primary)]/20 hover:text-[var(--text-primary)]/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
