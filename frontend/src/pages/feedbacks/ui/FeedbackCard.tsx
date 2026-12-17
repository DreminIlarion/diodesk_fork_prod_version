import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ticket, Calendar, Pencil, Trash2, ArrowUpRight } from 'lucide-react';
import type { Feedback } from '@/entities/api/client';
import { type UserOption } from '../model/types';
import { initials, fmtDate } from '../lib/helpers';
import { StarRating } from './StarRating';
import { RATING_LABELS } from '../model/config';

/* ==========================================================================
   FEEDBACK CARD
   ========================================================================== */
export function FeedbackCard({
  feedback,
  ticketMap,
  userMap,
  currentUserId,
  isAdmin, isClient,
  onEdit,
  onDelete,
}: {
  feedback: Feedback;
  ticketMap: Map<string, { number: string; title: string }>;
  userMap: Map<string, UserOption>;
  currentUserId?: string;
  isAdmin: boolean; isClient: boolean;
  onEdit: (feedback: Feedback) => void;
  onDelete: (feedback: Feedback) => void;
}) {
  const author = userMap.get(feedback.author_id);
  const ticket = ticketMap.get(feedback.ticket_id);

  const canManage =
    isAdmin || (isClient && feedback.author_id === currentUserId);

  const authorName =
    author?.full_name ||
    author?.username ||
    author?.email ||
    'Пользователь';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="
        group flex h-full flex-col
        desk-surface rounded-2xl
        border border-[var(--border-color)]
        bg-[var(--bg-card)]
        min-w-0 p-4 sm:p-5
        shadow-sm
        transition-colors
        hover:border-[var(--border-hover)]
      "
    >
      {/* AUTHOR */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {author?.avatar_url ? (
            <img
              src={author.avatar_url}
              alt=""
              className="h-11 w-11 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--hover-3)] text-sm font-semibold text-[var(--text-primary)]">
              {initials(authorName)}
            </div>
          )}

          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-[var(--text-primary)]">
              {authorName}
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--text-muted)]">
              <Calendar className="h-3.5 w-3.5" />
              {fmtDate(feedback.created_at)}
            </p>
          </div>
        </div>

        {canManage && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(feedback)}
              title="Редактировать отзыв"
              className="rounded-lg p-2 text-[var(--text-primary)]/45 hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)]"
            >
              <Pencil className="h-4 w-4" />
            </button>

            {isAdmin && <button
              type="button"
              onClick={() => onDelete(feedback)}
              title="Удалить отзыв"
              className="rounded-lg p-2 text-[var(--text-primary)]/45 hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>}
          </div>
        )}
      </div>

      {/* RATING */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <StarRating
          value={feedback.rating}
          readonly
          size="md"
        />

        <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          {RATING_LABELS[feedback.rating]}
        </span>
      </div>

      {/* COMMENT */}
      <div className="mt-3 flex-1">
        {feedback.comment ? (
          <p className="whitespace-pre-wrap break-words text-base leading-7 text-[var(--text-primary)]/75">
            {feedback.comment}
          </p>
        ) : (
          <p className="text-sm italic text-[var(--text-primary)]/30">
            Без комментария
          </p>
        )}
      </div>

      {/* TICKET */}
      <div className="mt-4 border-t border-[var(--border-color)] pt-4">
        {ticket ? (
          <Link
            to={`/tickets/${ticket.number}`}
            className="group/link flex items-center gap-2 text-sm text-[var(--text-primary)]/75 hover:text-[var(--accent)]"
          >
            <Ticket className="h-4 w-4 shrink-0" />

            <span className="shrink-0 font-medium">
              #{ticket.number}
            </span>

            <span className="min-w-0 flex-1 truncate">
              {ticket.title}
            </span>

            <ArrowUpRight className="h-4 w-4 shrink-0 opacity-50 transition-all group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-hover/link:opacity-100" />
          </Link>
        ) : (
          <span className="text-sm text-[var(--text-primary)]/30">
            Заявка не найдена
          </span>
        )}
      </div>
    </motion.article>
  );
}
