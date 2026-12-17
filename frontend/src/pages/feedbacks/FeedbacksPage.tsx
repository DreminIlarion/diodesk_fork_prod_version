import { collectPages } from '@/shared/lib/pagination';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Plus, Loader2, ChevronLeft, ChevronRight,
  RefreshCw, MessageSquare } from 'lucide-react';
import { feedbacksApi, ticketsApi, usersApi } from '@/entities/api/client';
import type { Feedback } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import { ActionButton } from '@/shared/ui/ActionButton';
import { type UserOption } from './model/types';
import { apiErr } from './lib/helpers';
import { TicketSelect } from './ui/TicketSelect';
import { AuthorSelect } from './ui/AuthorSelect';
import { RATING_LABELS } from './model/config';
import { FeedbackCard } from './ui/FeedbackCard';
import { StarRating } from './ui/StarRating';
import { RatingBar } from './ui/RatingBar';
import { CreateFeedbackModal } from './ui/CreateFeedbackModal';
import { EditFeedbackModal } from './ui/EditFeedbackModal';
import { DeleteFeedbackModal } from './ui/DeleteFeedbackModal';

/* ==========================================================================
   PAGE
   ========================================================================== */
export default function FeedbacksPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const { toast } = useToast();

  const presetTicketId = searchParams.get('ticket_id') ?? '';

  const isStaff =
    user?.roles?.some((role) =>
      ['admin', 'support_manager', 'support_agent', 'executor'].includes(role),
    ) ?? false;

  const [reviews, setReviews] = useState<Feedback[]>([]);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [filterRating, setFilterRating] = useState<number | null>(null);
  const [filterTicketId, setFilterTicketId] = useState(presetTicketId);
  const [filterTicketLabel, setFilterTicketLabel] = useState('');
  const [filterAuthorId, setFilterAuthorId] = useState('');
  const [filterAuthorLabel, setFilterAuthorLabel] = useState('');


  const [showCreate, setShowCreate] = useState(false);

  const [editFeedback, setEditFeedback] = useState<Feedback | null>(null);
  const [deleteFeedback, setDeleteFeedback] = useState<Feedback | null>(null);

  const [userMap, setUserMap] = useState<Map<string, UserOption>>(new Map());
  const [ticketMap, setTicketMap] = useState<
    Map<string, { number: string; title: string }>
  >(new Map());

  // The ticket endpoint returns the ticket's reviews regardless of the author filter.
  const scoped = useMemo(() => filterAuthorId
    ? reviews.filter(item => item.author_id === filterAuthorId) : reviews,
    [reviews, filterAuthorId]);
  const stats = useMemo(() => {
    const distribution = [0, 0, 0, 0, 0];
    let sum = 0;
    for (const { rating } of scoped) {
      distribution[rating - 1]++;
      sum += rating;
    }
    return { distribution, total: scoped.length, avg: scoped.length ? sum / scoped.length : 0 };
  }, [scoped]);

  const matching = useMemo(() => filterRating
    ? scoped.filter(item => item.rating === filterRating) : scoped,
    [scoped, filterRating]);
  const totalItems = matching.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / 12));
  const feedbacks = matching.slice((page - 1) * 12, page * 12);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  /* LOAD USERS */

  const loadUsers = useCallback(async () => {
    try {
      const response = await usersApi.directory();

      const map = new Map<string, UserOption>();

      response.items.forEach((item: any) => {
        map.set(item.id, item);
      });

      setUserMap(map);
    } catch {
      // Не блокируем загрузку отзывов
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  /* LOAD TICKET INFO */

  const loadTicketInfo = useCallback(async () => {
    try {
      const response = await collectPages((page, size) => ticketsApi.getAllWithFilters(page, size, {}));

      const map = new Map<string, { number: string; title: string }>();

      response.items.forEach((ticket: any) => {
        map.set(ticket.id, {
          number: String(ticket.number),
          title: String(ticket.title || ''),
        });
      });

      setTicketMap(map);
    } catch {
      // Отзывы могут отображаться без данных заявки
    }
  }, []);

  useEffect(() => {
    void loadTicketInfo();
  }, [loadTicketInfo]);

  useEffect(() => {
    if (!filterAuthorId) {
      setFilterAuthorLabel('');
      return;
    }

    const author = userMap.get(filterAuthorId);

    if (author) {
      setFilterAuthorLabel(
        author.full_name || author.username || author.email,
      );
    }
  }, [filterAuthorId, userMap]);

  useEffect(() => {
    if (!filterTicketId) {
      setFilterTicketLabel('');
      return;
    }

    const ticket = ticketMap.get(filterTicketId);

    if (ticket) {
      setFilterTicketLabel(`#${ticket.number} — ${ticket.title}`);
    }
  }, [filterTicketId, ticketMap]);

  /* FETCH */

  const latest = useRef(0);
  const fetchFeedbacks = useCallback(
    async (silent = false) => {
      const request = ++latest.current;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const result = await collectPages((number, size) => feedbacksApi.getAll(number, size, {
          ticketId: filterTicketId || undefined,
          author_id: filterAuthorId || undefined,
        }));
        if (request === latest.current) setReviews(result.items);
      } catch (error: any) {
        if (request !== latest.current) return;
        if (!silent) setReviews([]);
        toast({
          title: 'Ошибка загрузки',
          description: apiErr(error),
          variant: 'destructive',
        });
      } finally {
        if (request === latest.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [
      filterTicketId,
      filterAuthorId,
      toast,
    ],
  );

  useEffect(() => {
    void fetchFeedbacks();
  }, [fetchFeedbacks]);

  const refresh = () => {
    void fetchFeedbacks(true);
  };

  const resetFilters = () => {
    setFilterRating(null);
    setFilterTicketId('');
    setFilterTicketLabel('');
    setFilterAuthorId('');
    setFilterAuthorLabel('');
    setPage(1);
  };

  const hasActiveFilters =
    !!filterRating ||
    !!filterTicketId ||
    !!filterAuthorId;

  const pageNumbers = (() => {
    const pages: number[] = [];
    const total = Math.min(totalPages, 7);

    for (let index = 0; index < total; index++) {
      let number: number;

      if (totalPages <= 7) {
        number = index + 1;
      } else if (page <= 4) {
        number = index + 1;
      } else if (page >= totalPages - 3) {
        number = totalPages - 6 + index;
      } else {
        number = page - 3 + index;
      }

      pages.push(number);
    }

    return pages;
  })();

  /* RENDER */

  return (
    <div className="desk-section">
      <SectionHeader title="Отзывы" count={loading ? undefined : totalItems} subtitle="Оценки качества работы по закрытым заявкам">
        <ActionButton type="button" onClick={() => setShowCreate(true)}><Plus size={18}/>Оставить отзыв</ActionButton>
      </SectionHeader>

      <section aria-label="Фильтры отзывов" className="grid items-center gap-5 desk-surface rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 text-[var(--text-primary)] sm:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_minmax(250px,32%)] sm:p-5">
        <div className="flex items-center justify-between gap-3 sm:flex-col sm:px-5">
          <div className="text-center">
            <p className="text-sm text-[var(--text-muted)]">Средняя оценка</p>
            <strong className="my-1 block text-4xl tabular-nums">
              {stats.total ? stats.avg.toLocaleString('ru', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '—'}
            </strong>
            <StarRating value={Math.round(stats.avg)} readonly size="sm" />
          </div>
          <button type="button" aria-pressed={!filterRating} onClick={() => { setFilterRating(null); setPage(1); }}
            className="rounded-xl px-3 py-2 text-sm transition-colors hover:bg-[var(--hover-2)] aria-pressed:bg-[var(--hover-2)]">
            Все оценки · {stats.total}
          </button>
        </div>
        <div role="group" aria-label="Отбор по оценке" className="min-w-0">
          {[5, 4, 3, 2, 1].map(star => (
            <RatingBar key={star} star={star} count={stats.distribution[star-1]} total={stats.total}
              selected={filterRating === star}
              onSelect={() => { setFilterRating(filterRating === star ? null : star); setPage(1); }} />
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-3 sm:col-span-2 lg:col-span-1 lg:border-l lg:border-[var(--border-color)] lg:pl-5">
          <div className="min-w-0">
            <TicketSelect
              value={filterTicketId}
              label={filterTicketLabel}
              onChange={(id, label) => {
                setFilterTicketId(id);
                setFilterTicketLabel(label);
                setPage(1);
              }}
              placeholder="Все заявки"
            />
          </div>

          {isStaff && (
            <div className="min-w-0">
              <AuthorSelect
                value={filterAuthorId}
                label={filterAuthorLabel}
                onChange={(id, label) => {
                  setFilterAuthorId(id);
                  setFilterAuthorLabel(label);
                  setPage(1);
                }}
              />
            </div>
          )}

          <div className="flex gap-2">
          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            className="h-[44px] flex-1 rounded-xl border border-[var(--border-color)] px-4 text-sm text-[var(--text-primary)]/55 hover:bg-[var(--hover-2)] disabled:cursor-not-allowed disabled:opacity-30"
          >
            Сбросить
          </button>

          <button
            type="button"
            onClick={refresh}
            disabled={loading || refreshing}
            title="Обновить"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-[var(--border-color)] text-[var(--text-primary)]/55 hover:bg-[var(--hover-2)] disabled:opacity-30"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
        </div>
      </section>

      <section className="min-w-0">
          <h2 className="mb-4 text-lg font-semibold text-[var(--text-primary)]" aria-live="polite">
            {filterRating ? RATING_LABELS[filterRating] + ' · ' + filterRating + ' из 5' : 'Последние отзывы'}
          </h2>
          {loading ? (
            <div className="flex items-center justify-center desk-surface rounded-2xl border border-[var(--border-color)] py-24">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
            </div>
          ) : feedbacks.length === 0 ? (
            <div className="desk-surface rounded-2xl border border-[var(--border-color)] px-6 py-20 text-center">
              <MessageSquare className="mx-auto h-12 w-12 text-[var(--text-primary)]/20" />

              <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
                {hasActiveFilters ? 'Ничего не найдено' : 'Отзывов пока нет'}
              </h3>

              <p className="mt-2 text-sm text-[var(--text-primary)]/45">
                {hasActiveFilters
                  ? 'Попробуйте изменить параметры фильтрации'
                  : 'Оставьте первый отзыв по закрытой заявке'}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 rounded-xl bg-[var(--hover-2)] px-5 py-2.5 text-sm text-[var(--text-primary)]/65 hover:bg-[var(--hover-3)]"
                >
                  Сбросить фильтры
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {feedbacks.map((feedback) => (
                    <FeedbackCard
                      key={feedback.id}
                      feedback={feedback}
                      ticketMap={ticketMap}
                      userMap={userMap}
                      currentUserId={user?.user_id}
                      isStaff={isStaff}
                      onEdit={setEditFeedback}
                      onDelete={setDeleteFeedback}
                    />
                  ))}
                </AnimatePresence>
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    disabled={page === 1}
                    className="rounded-xl bg-[var(--hover-2)] p-2.5 text-[var(--text-primary)]/60 disabled:opacity-20"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  {pageNumbers.map((number) => (
                    <button
                      key={number}
                      type="button"
                      onClick={() => setPage(number)}
                      className={`h-10 w-10 rounded-xl text-sm font-medium ${
                        page === number
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--hover-2)] text-[var(--text-primary)]/60 hover:bg-[var(--hover-3)]'
                      }`}
                    >
                      {number}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    disabled={page === totalPages}
                    className="rounded-xl bg-[var(--hover-2)] p-2.5 text-[var(--text-primary)]/60 disabled:opacity-20"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>

      {/* MODALS */}
      <AnimatePresence>
        {showCreate && (
          <CreateFeedbackModal
            presetTicketId={filterTicketId || undefined}
            presetTicketLabel={filterTicketId ? filterTicketLabel : undefined}
            onClose={() => setShowCreate(false)}
            onCreated={() => {
              setShowCreate(false);
              void fetchFeedbacks();
            }}
          />
        )}
      </AnimatePresence>

      {editFeedback && (
        <EditFeedbackModal
          feedback={editFeedback}
          onClose={() => setEditFeedback(null)}
          onUpdated={() => {
            setEditFeedback(null);
            void fetchFeedbacks();
          }}
        />
      )}

      {deleteFeedback && (
        <DeleteFeedbackModal
          feedback={deleteFeedback}
          onClose={() => setDeleteFeedback(null)}
          onDeleted={() => {
            setDeleteFeedback(null);
            void fetchFeedbacks();
          }}
        />
      )}
    </div>
  );
}
