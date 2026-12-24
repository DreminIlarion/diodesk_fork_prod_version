import { collectPages } from '@/shared/lib/pagination';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Flame, Ticket, Timer } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { ticketsApi, counterpartiesApi, projectsApi, productsApi } from '@/entities/api/client';
import type { TicketListItem, Counterparty, Project } from '@/entities/types';
import { getGreeting } from '../lib/helpers';
import { ACTIVE_STATUSES, RESOLVED_STATUSES } from './config';
import { type ChartPoint } from './types';

export function useDashboardModel() {
  const navigate = useNavigate();

  const { user } =
    useAuthStore();

  const [
    tickets,
    setTickets,
  ] = useState<
    TicketListItem[]
  >([]);

  const [
    ticketsTotal,
    setTicketsTotal,
  ] = useState(0);

  const [
    counterparty,
    setCounterparty,
  ] = useState<Counterparty | null>(
    null,
  );

  const [
    projects,
    setProjects,
  ] = useState<Project[]>([]);

  const [
    counterparties,
    setCounterparties,
  ] = useState<Counterparty[]>([]);

  const [
    productsCount,
    setProductsCount,
  ] = useState(0);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    searchQuery,
    setSearchQuery,
  ] = useState('');

  /* ------------------------------------------------------------------------
     ROLES
  ------------------------------------------------------------------------ */

  const userRoles =
    user?.roles ?? [];

  const isCustomer =
    userRoles.includes(
      'customer',
    ) ||
    userRoles.includes(
      'customer_admin',
    );

  const isSupport =
    userRoles.includes('admin') ||
    userRoles.includes(
      'support_manager',
    ) ||
    userRoles.includes(
      'support_agent',
    );

  /* ------------------------------------------------------------------------
     GREETING
  ------------------------------------------------------------------------ */

  const greeting = useMemo(
    () => getGreeting(),
    [],
  );

  const GreetingIcon =
    greeting.icon;

  const greetingName =
    useMemo(() => {
      if (!user?.full_name) {
        return (
          user?.username ||
          ''
        );
      }

      const parts =
        user.full_name
          .trim()
          .split(/\s+/);

      /*
       * Предполагаем формат:
       * Фамилия Имя Отчество
       */
      if (parts.length >= 2) {
        return parts[1];
      }

      return parts[0];
    }, [
      user?.full_name,
      user?.username,
    ]);

  /* ------------------------------------------------------------------------
     LOAD
  ------------------------------------------------------------------------ */

  useEffect(() => {
    let cancelled = false;

    const loadData =
      async () => {
        try {
          const ticketsPromise =
            collectPages(ticketsApi.getAll)
              .then(
                (response) => ({
                  items:
                    response.items ??
                    [],
                  total:
                    response.total_items ??
                    response.items
                      ?.length ??
                    0,
                }),
              )
              .catch(() => ({
                items: [],
                total: 0,
              }));

          const projectsPromise =
            (
              isCustomer
                ? projectsApi.getMyProjects(
                    'all',
                    1,
                    5,
                  )
                : projectsApi.getAll(
                    1,
                    5,
                  )
            )
              .then(
                (response) =>
                  response.items ??
                  [],
              )
              .catch(
                () => [],
              );

          const counterpartyPromise =
            isCustomer &&
            user?.counterparty_id
              ? counterpartiesApi
                  .getById(
                    user.counterparty_id,
                  )
                  .catch(
                    () => null,
                  )
              : Promise.resolve(
                  null,
                );

          const counterpartiesPromise =
            isSupport
              ? counterpartiesApi
                  .getAll(
                    1,
                    5,
                  )
                  .then(
                    (response) =>
                      response.items ??
                      [],
                  )
                  .catch(
                    () => [],
                  )
              : Promise.resolve(
                  [],
                );

          const productsPromise = isCustomer
            ? user?.counterparty_id
              ? counterpartiesApi.getProducts(user.counterparty_id, 1, 1)
                  .then(response => response.total_items ?? 0).catch(() => 0)
              : Promise.resolve(0)
            : productsApi
              .getProducts({
                page: 1,
                size: 1,
              })
              .then(
                (response) =>
                  response.total_items ??
                  0,
              )
              .catch(
                () => 0,
              );

          const [
            ticketsResult,
            projectsData,
            counterpartyData,
            counterpartiesData,
            productsTotal,
          ] =
            await Promise.all([
              ticketsPromise,
              projectsPromise,
              counterpartyPromise,
              counterpartiesPromise,
              productsPromise,
            ]);

          if (cancelled) {
            return;
          }

          setTickets(
            ticketsResult.items,
          );

          setTicketsTotal(
            ticketsResult.total,
          );

          setProjects(
            projectsData,
          );

          setCounterparty(
            counterpartyData,
          );

          setCounterparties(
            counterpartiesData,
          );

          setProductsCount(
            productsTotal,
          );
        } catch (error) {
          console.error(
            'Dashboard load error:',
            error,
          );
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [
    isCustomer,
    isSupport,
    user?.counterparty_id,
  ]);

  /* ------------------------------------------------------------------------
     STATS
  ------------------------------------------------------------------------ */

  const stats = useMemo(
    () => ({
      total: ticketsTotal,

      new: tickets.filter(
        (ticket) =>
          ticket.status ===
          'new',
      ).length,

      inProgress:
        tickets.filter(
          (ticket) =>
            ACTIVE_STATUSES.includes(
              ticket.status,
            ),
        ).length,

      critical:
        tickets.filter(
          (ticket) =>
            ticket.priority ===
              'critical' &&
            !RESOLVED_STATUSES.includes(
              ticket.status,
            ),
        ).length,

      resolved:
        tickets.filter(
          (ticket) =>
            RESOLVED_STATUSES.includes(
              ticket.status,
            ),
        ).length,

      waiting:
        tickets.filter(
          (ticket) =>
            ticket.status ===
            'waiting',
        ).length,
    }),
    [
      tickets,
      ticketsTotal,
    ],
  );

  /*
   * Пока считаем % относительно
   * загруженной выборки.
   */
  const resolvePercent =
    tickets.length > 0
      ? Math.round(
          (stats.resolved /
            tickets.length) *
            100,
        )
      : 0;

  /* ------------------------------------------------------------------------
     LAST 7 DAYS
  ------------------------------------------------------------------------ */

  const ticketsLast7Days =
    useMemo<ChartPoint[]>(
      () => {
        const today =
          new Date();

        today.setHours(
          0,
          0,
          0,
          0,
        );

        const firstDay =
          new Date(today);

        firstDay.setDate(
          firstDay.getDate() -
            6,
        );

        return Array.from(
          { length: 7 },
          (_, index) => {
            const dayStart =
              new Date(
                firstDay,
              );

            dayStart.setDate(
              firstDay.getDate() +
                index,
            );

            const dayEnd =
              new Date(
                dayStart,
              );

            dayEnd.setDate(
              dayStart.getDate() +
                1,
            );

            const value =
              tickets.filter(
                (ticket) => {
                  const time =
                    new Date(
                      ticket.created_at,
                    ).getTime();

                  return (
                    time >=
                      dayStart.getTime() &&
                    time <
                      dayEnd.getTime()
                  );
                },
              ).length;

            const weekday =
              dayStart
                .toLocaleDateString(
                  'ru-RU',
                  {
                    weekday:
                      'short',
                  },
                )
                .replace(
                  '.',
                  '',
                );

            const label =
              weekday
                .charAt(0)
                .toUpperCase() +
              weekday.slice(1);

            return {
              label,
              value,
              isToday:
                index === 6,
            };
          },
        );
      },
      [tickets],
    );

  /* ------------------------------------------------------------------------
     HELPERS
  ------------------------------------------------------------------------ */

  const formatDate = (
    date: string,
  ) =>
    new Date(
      date,
    ).toLocaleDateString(
      'ru-RU',
      {
        day: 'numeric',
        month: 'short',
      },
    );

  const formatTime = (
    date: string,
  ) =>
    new Date(
      date,
    ).toLocaleTimeString(
      'ru-RU',
      {
        hour: '2-digit',
        minute: '2-digit',
      },
    );

  const handleSearch = () => {
    const query =
      searchQuery.trim();

    if (!query) return;

    navigate(
      `/tickets?search=${encodeURIComponent(query)}`,
    );
  };

  const goToTickets =
    useCallback(
      (opts?: {
        status?: string[];
        priority?: string;
      }) => {
        const params =
          new URLSearchParams();

        (
          opts?.status ?? []
        ).forEach(
          (status) =>
            params.append(
              'status',
              status,
            ),
        );

        if (opts?.priority) {
          params.set(
            'priority',
            opts.priority,
          );
        }

        const query =
          params.toString();

        navigate(
          query
            ? `/tickets?${query}`
            : '/tickets',
        );
      },
      [navigate],
    );

  const displayedTickets =
    tickets.slice(0, 7);

  /* ------------------------------------------------------------------------
     STAT CARDS
  ------------------------------------------------------------------------ */

  const statCards = [
    {
      label:
        'Всего заявок',

      value:
        stats.total,

      description:
        stats.new > 0
          ? `${stats.new} новых`
          : 'Новых заявок нет',

      icon: Ticket,

      iconColor:
        'text-[var(--info)]',

      iconBackground:
        'bg-[var(--info)]/10',

      onClick: () =>
        goToTickets(),
    },

    {
      label:
        'Активные заявки',

      value:
        stats.inProgress,

      description:
        'Требуют внимания',

      icon: Timer,

      iconColor:
        'text-[var(--status-open-text)]',

      iconBackground:
        'bg-[var(--status-open-bg)]',

      onClick: () =>
        goToTickets({
          status:
            ACTIVE_STATUSES,
        }),
    },

    {
      label:
        'Критические',

      value:
        stats.critical,

      description:
        stats.critical > 0
          ? 'Проверить в первую очередь'
          : 'Критичных заявок нет',

      icon: Flame,

      iconColor:
        'text-[var(--accent)]',

      iconBackground:
        'bg-[var(--accent-soft)]',

      onClick: () =>
        goToTickets({
          status:
            ACTIVE_STATUSES,
          priority:
            'critical',
        }),
    },

    {
      label: 'Решено',

      value:
        stats.resolved,

      description:
        `${resolvePercent}% от загруженных заявок`,

      icon: CheckCircle2,

      iconColor:
        'text-[var(--success)]',

      iconBackground:
        'bg-[var(--success)]/10',

      onClick: () =>
        goToTickets({
          status:
            RESOLVED_STATUSES,
        }),
    },
  ];

  return {
    productsCount, greetingName, loading, GreetingIcon, greeting, handleSearch, searchQuery, setSearchQuery,
    navigate, statCards, tickets, displayedTickets, formatDate, formatTime,
    ticketsLast7Days, isSupport, goToTickets, stats, projects, counterparties,
    isCustomer, counterparty,
  };
}
