import { collectPages } from '@/shared/lib/pagination';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Star, Filter, Plus, Loader2, Check, ChevronDown, ChevronLeft, ChevronRight,
  RefreshCw, MessageSquare, BarChart3 } from 'lucide-react';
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

  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [filterRating, setFilterRating] = useState<number | null>(null);
  const [filterTicketId, setFilterTicketId] = useState(presetTicketId);
  const [filterTicketLabel, setFilterTicketLabel] = useState('');
  const [filterAuthorId, setFilterAuthorId] = useState('');
  const [filterAuthorLabel, setFilterAuthorLabel] = useState('');

  const [showRatingFilter, setShowRatingFilter] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const [editFeedback, setEditFeedback] = useState<Feedback | null>(null);
  const [deleteFeedback, setDeleteFeedback] = useState<Feedback | null>(null);

  const [userMap, setUserMap] = useState<Map<string, UserOption>>(new Map());
  const [ticketMap, setTicketMap] = useState<
    Map<string, { number: string; title: string }>
  >(new Map());

  const [stats, setStats] = useState({
    avg: 0,
    total: 0,
    distribution: [0, 0, 0, 0, 0] as [
      number,
      number,
      number,
      number,
      number,
    ],
  });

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

  /* STATS */

  const loadAllFeedbacksForStats = useCallback(
    async (filters: { ticketId?: string; author_id?: string }) => {
      let currentPage = 1;
      const all: Feedback[] = [];
      let hasNext = true;

      while (hasNext) {
        const response = await feedbacksApi.getAll(
          currentPage,
          100,
          filters,
        );

        all.push(...response.items);
        hasNext = response.has_next;
        currentPage += 1;
      }

      return all;
    },
    [],
  );

  /* FETCH */

  const fetchFeedbacks = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const filters: any = {};

        if (filterRating) filters.rating = filterRating;
        if (filterTicketId) filters.ticketId = filterTicketId;
        if (filterAuthorId) filters.author_id = filterAuthorId;

        const response = await feedbacksApi.getAll(page, 12, filters);

        setFeedbacks(response.items);
        setTotalItems(response.total_items);
        setTotalPages(response.total_pages);

        const statsItems = await loadAllFeedbacksForStats({
          ...(filterTicketId ? { ticketId: filterTicketId } : {}),
          ...(filterAuthorId ? { author_id: filterAuthorId } : {}),
        });

        const distribution: [
          number,
          number,
          number,
          number,
          number,
        ] = [0, 0, 0, 0, 0];

        let sum = 0;

        statsItems.forEach((feedback) => {
          if (feedback.rating >= 1 && feedback.rating <= 5) {
            distribution[feedback.rating - 1] += 1;
            sum += feedback.rating;
          }
        });

        setStats({
          avg: statsItems.length > 0 ? sum / statsItems.length : 0,
          total: statsItems.length,
          distribution,
        });
      } catch (error: any) {
        toast({
          title: 'Ошибка загрузки',
          description: apiErr(error),
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      page,
      filterRating,
      filterTicketId,
      filterAuthorId,
      toast,
      loadAllFeedbacksForStats,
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

      {/* FILTERS */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-[280px]">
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
            <div className="w-full sm:w-[240px]">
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

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowRatingFilter((prev) => !prev)}
              className={`
                flex h-[50px] items-center gap-2 rounded-xl border px-4
                text-sm font-medium transition-colors
                ${
                  filterRating
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                    : 'border-[var(--border-color)] bg-[var(--hover-2)] text-[var(--text-primary)]/65 hover:bg-[var(--hover-3)]'
                }
              `}
            >
              <Filter className="h-4 w-4" />

              {filterRating ? `${filterRating} звёзд` : 'Все оценки'}

              <ChevronDown className="h-4 w-4" />
            </button>

            {showRatingFilter && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowRatingFilter(false)}
                />

                <div className="absolute right-0 top-full z-20 mt-2 w-60 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterRating(null);
                      setPage(1);
                      setShowRatingFilter(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-sm text-[var(--text-primary)]/70 hover:bg-[var(--hover-2)]"
                  >
                    Все оценки
                    {!filterRating && (
                      <Check className="h-4 w-4 text-emerald-500" />
                    )}
                  </button>

                  {[5, 4, 3, 2, 1].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => {
                        setFilterRating(rating);
                        setPage(1);
                        setShowRatingFilter(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left hover:bg-[var(--hover-2)]"
                    >
                      <span className="flex gap-0.5">
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            className={`h-3.5 w-3.5 ${
                              index < rating
                                ? 'fill-emerald-500 text-emerald-500'
                                : 'text-[var(--text-primary)]/15'
                            }`}
                          />
                        ))}
                      </span>

                      <span className="flex-1 text-xs text-[var(--text-primary)]/65">
                        {RATING_LABELS[rating]}
                      </span>

                      {filterRating === rating && (
                        <Check className="h-4 w-4 text-emerald-500" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            className="h-[50px] rounded-xl border border-[var(--border-color)] px-4 text-sm text-[var(--text-primary)]/55 hover:bg-[var(--hover-2)] disabled:cursor-not-allowed disabled:opacity-30"
          >
            Сбросить
          </button>

          <button
            type="button"
            onClick={refresh}
            disabled={loading || refreshing}
            title="Обновить"
            className="flex h-[50px] w-[50px] items-center justify-center rounded-xl border border-[var(--border-color)] text-[var(--text-primary)]/55 hover:bg-[var(--hover-2)] disabled:opacity-30"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* FEEDBACKS */}
        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Список отзывов
              </h2>

              <p className="mt-1 text-sm text-[var(--text-primary)]/40">
                {totalItems} отзывов
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-[var(--border-color)] py-24">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
            </div>
          ) : feedbacks.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-color)] px-6 py-20 text-center">
              <MessageSquare className="mx-auto h-12 w-12 text-[var(--text-primary)]/20" />

              <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
                Отзывов пока нет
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
              <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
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

        {/* STATISTICS */}
        <aside className="xl:sticky xl:top-5">
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-5 w-5 text-[var(--text-primary)]/45" />

              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Статистика оценок
              </h2>
            </div>

            {stats.total > 0 ? (
              <>
                <div className="mt-7 border-b border-[var(--border-color)] pb-6">
                  <p className="text-sm text-[var(--text-primary)]/45">
                    Средняя оценка
                  </p>

                  <div className="mt-3 flex items-end gap-2">
                    <span className="text-5xl font-bold leading-none text-[var(--text-primary)] tabular-nums">
                      {stats.avg.toFixed(1)}
                    </span>

                    <span className="mb-1 text-base text-[var(--text-primary)]/40">
                      / 5
                    </span>
                  </div>

                  <div className="mt-4">
                    <StarRating
                      value={Math.round(stats.avg)}
                      readonly
                      size="md"
                    />
                  </div>

                  <p className="mt-3 text-sm text-[var(--text-primary)]/40">
                    На основе {stats.total} отзывов
                  </p>
                </div>

                <div className="mt-6 space-y-4">
                  <p className="text-sm font-medium text-[var(--text-primary)]/65">
                    Распределение оценок
                  </p>

                  {[5, 4, 3, 2, 1].map((star) => (
                    <RatingBar
                      key={star}
                      star={star}
                      count={stats.distribution[star - 1]}
                      total={stats.total}
                    />
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-6 text-sm text-[var(--text-primary)]/40">
                Пока нет данных для статистики
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* MODALS */}
      <AnimatePresence>
        {showCreate && (
          <CreateFeedbackModal
            presetTicketId={presetTicketId || undefined}
            presetTicketLabel={presetTicketId ? filterTicketLabel : undefined}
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
