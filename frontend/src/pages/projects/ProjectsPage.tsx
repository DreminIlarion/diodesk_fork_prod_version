import { canViewTasks } from '@/entities/session/model/taskAccess';
import { collectPages } from '@/shared/lib/pagination';
import { StatCard } from '@/shared/ui/StatCard';
import { Archive, CircleCheck, CirclePause, CirclePlay, CircleX, Folders, LayoutGrid, List } from 'lucide-react';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Loader2, X, Filter, ChevronRight, ChevronLeft, Building2 } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { Project } from '@/entities/types';
import { projectsApi, counterpartiesApi } from '@/entities/api/client';
import { ActionButton } from '@/shared/ui/ActionButton';
import { type ProjectRole, type ProjectStatus } from './model/types';
import { RoleDropdown } from './ui/RoleDropdown';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
import { STATUS_OPTIONS, ROLE_OPTIONS } from './model/config';
import { CounterpartyFilter } from './ui/CounterpartyFilter';
import { FilterTag } from '@/shared/ui/FilterTag';
import { EmptyState } from './ui/EmptyState';
import { ProjectGrid } from './ui/ProjectGrid';

const statusIcons = {
  active: CirclePlay, completed: CircleCheck, on_hold: CirclePause, archived: Archive, cancelled: CircleX,
};
const views = [
  { id: 'grid', label: 'Карточки', icon: LayoutGrid },
  { id: 'list', label: 'Список', icon: List },
] as const;

export default function ProjectsPage() {
  const accountId = useAuthStore(s => s.user?.id || s.user?.user_id);
  return accountId ? <ProjectCatalog key={accountId} storageKey={'projects:filters:' + accountId}/> : null;
}

function ProjectCatalog({ storageKey }: { storageKey: string }) {
  const [saved] = useState(() => {
    try { return new URLSearchParams(localStorage.getItem(storageKey) ?? ''); }
    catch { return new URLSearchParams(); }
  });
  const { user } = useAuthStore();
  const navigate = useNavigate();

  /* ── Роли ── */
  const account = user as typeof user & { roles?: string[]; id?: string };
  const roles = account?.roles ?? (account?.role ? [account.role] : []);
  const isCustomer = roles.includes('customer');
  const isCustomerAdmin = roles.includes('customer_admin');
  const isSupport = roles.includes('support_agent') || roles.includes('support_manager');
  const isAdmin = roles.includes('admin');
  const canCreateProject = isSupport || isAdmin;
  const isCustomerOrAdmin = isCustomer || isCustomerAdmin;

  /* ── Состояния ── */
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState(saved.get('search') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [projectRole, setProjectRole] = useState<ProjectRole>(() =>
    isCustomer ? ROLE_OPTIONS.find(r => r.value === saved.get('role'))?.value ?? 'all' : 'all');
  const [showFilters, setShowFilters] = useState(false);

  const [statusFilters, setStatusFilters] = useState<ProjectStatus[]>(() =>
    STATUS_OPTIONS.filter(option => saved.getAll('status').includes(option.value)).map(option => option.value));
  const [counterpartyFilter, setCounterpartyFilter] = useState(isCustomerOrAdmin ? '' : saved.get('company') ?? '');

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('search', search.trim());
    if (projectRole !== 'all') next.set('role', projectRole);
    if (counterpartyFilter) next.set('company', counterpartyFilter);
    statusFilters.forEach(status => next.append('status', status));
    try {
      if (next.size) localStorage.setItem(storageKey, next.toString());
      else localStorage.removeItem(storageKey);
    } catch { /* Фильтрация доступна и без локального хранилища. */ }
  }, [storageKey, search, projectRole, counterpartyFilter, statusFilters]);
  const [counterparties, setCounterparties] = useState<{ id: string; name: string }[]>([]);
  const [view, setView] = useState<'grid' | 'list'>(() =>
    localStorage.getItem('desk.projects.view') === 'list' ? 'list' : 'grid',
  );

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    on_hold: 0,
    archived: 0,
    completed: 0,
    cancelled: 0,
  });

  /* ── Производные ── */
  const hasActiveFiltersCount = [
    statusFilters.length > 0,
    !!counterpartyFilter,
  ].filter(Boolean).length;

  const hasFilters = !!(
    search ||
    (isCustomer && projectRole !== 'all') ||
    statusFilters.length ||
    counterpartyFilter
  );

  const isSearching = search !== debouncedSearch;

  /* ── Debounce ── */
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  /* ── Сброс страницы ── */
  useEffect(() => {
    setPage(1);
  }, [projectRole, debouncedSearch, statusFilters, counterpartyFilter]);

  /* ── Загрузка статистики ── */
  const loadStats = useCallback(async () => {
    if (isCustomerOrAdmin) return;

    try {
      const [all, active, onHold, archived, completed, cancelled] = await Promise.all([
        projectsApi.getAll(1, 1, {}),
        projectsApi.getAll(1, 1, { statuses: ['active'] }),
        projectsApi.getAll(1, 1, { statuses: ['on_hold'] }),
        projectsApi.getAll(1, 1, { statuses: ['archived'] }),
        projectsApi.getAll(1, 1, { statuses: ['completed'] }),
        projectsApi.getAll(1, 1, { statuses: ['cancelled'] }),
      ]);

      setStats({
        total: all.total_items,
        active: active.total_items,
        on_hold: onHold.total_items,
        archived: archived.total_items,
        completed: completed.total_items,
        cancelled: cancelled.total_items,
      });
    } catch (e) {
      console.error('loadStats error:', e);
    }
  }, [isCustomerOrAdmin]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  /* ── Загрузка контрагентов ── */
  useEffect(() => {
    if (isCustomerOrAdmin) return;

    let cancelled = false;

    (async () => {
      try {
        const all: { id: string; name: string }[] = [];
        let page = 1;
        let totalPages = 1;

        do {
          const res = await counterpartiesApi.getAll(page, 100);
          all.push(...res.items.map((c: any) => ({ id: c.id, name: c.name })));
          totalPages = res.total_pages ?? 1;
          page += 1;
        } while (page <= totalPages);

        if (!cancelled) setCounterparties(all);
      } catch {
        if (!cancelled) setCounterparties([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isCustomerOrAdmin]);

  /* ── Загрузка проектов ── */
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let stale = false;
    async function loadProjects() {
      setLoading(true);
      setFailed(false);
      try {
        const filters = {
          counterparty_id: counterpartyFilter || undefined,
          statuses: statusFilters.length ? statusFilters : undefined,
          q: debouncedSearch || undefined,
        };

        if (isCustomerOrAdmin && (filters.q || filters.statuses || projectRole === 'member')) {
          const { items } = await collectPages((page, size) => projectsApi.getMyProjects(projectRole, page, size));
          if (stale) return;
          const query = filters.q?.trim().toLowerCase();
          const matches = items.filter(project =>
            (projectRole !== 'member' || project.owner_id !== (account?.id ?? account?.user_id)) &&
            (!filters.statuses || filters.statuses.includes(project.status)) &&
            (!query || [project.name, project.key].some(value => value?.toLowerCase().includes(query)))
          );
          setProjects(matches.slice((page - 1) * 20, page * 20));
          setTotalPages(Math.max(1, Math.ceil(matches.length / 20)));
          setTotalItems(matches.length);
          return;
        }
        const response = isCustomerOrAdmin
          ? await projectsApi.getMyProjects(projectRole, page, 20)
          : await projectsApi.getAll(page, 20, filters);

        if (stale) return;
        setProjects(response.items || []);
        setTotalPages(response.total_pages || 1);
        setTotalItems(response.total_items || 0);
      } catch (e) {
        if (!stale) setFailed(true);
      } finally {
        if (!stale) setLoading(false);
      }
    }
    void loadProjects();
    return () => {
      stale = true;
    };
  }, [
    page,
    projectRole,
    isCustomerOrAdmin,
    statusFilters,
    counterpartyFilter,
    debouncedSearch,
    retry,
  ]);

  const resetFilters = () => {
    setSearch('');
    setProjectRole('all');
    setStatusFilters([]);
    setCounterpartyFilter('');
    setPage(1);
  };

  return (
    <div className="desk-section projects-catalog">
      <SectionHeader title={isCustomerOrAdmin ? 'Мои проекты' : 'Проекты'}
        count={loading || isSearching || failed ? undefined : totalItems}
        subtitle={<span aria-live="polite">{loading || isSearching ? 'Загрузка…' : failed ? 'Ошибка загрузки' : hasFilters ? 'Результаты поиска и фильтрации' : 'Проекты и ход выполнения задач'}</span>}>
        {canCreateProject && <ActionButton onClick={() => navigate('/projects/new', { state: { projectOrigin: 'projects' } })}><Plus size={18}/>Создать проект</ActionButton>}
      </SectionHeader>

      {!isCustomerOrAdmin && (
        <div className="section-stats project-stats" role="group" aria-label="Статус проекта">
          <StatCard label="Все проекты" value={stats.total} icon={Folders}
            active={!statusFilters.length} onClick={() => setStatusFilters([])} />
          {STATUS_OPTIONS.map(({ value, label }) => (
            <StatCard key={value} label={label} value={stats[value]} icon={statusIcons[value]}
              active={statusFilters.includes(value)}
              onClick={() => setStatusFilters(statusFilters.includes(value) ? [] : [value])} />
          ))}
        </div>
      )}

      {/* Search + Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2.5">
          {/* Поиск */}
          <div className="flex-1 min-w-[170px] max-w-md relative">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/40 pointer-events-none"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Поиск по названию, ключу или описанию"
              placeholder="Поиск проектов"
              className="section-search"
            />

            {isSearching && (
              <Loader2
                size={15}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--accent)]/50 animate-spin"
              />
            )}

            {!isSearching && search && (
              <button
                type="button"
                aria-label="Очистить поиск"
                onClick={() => setSearch('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-md
                           text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60
                           hover:bg-[var(--hover-2)] transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Кнопка «Фильтры» */}
          <button data-control data-active={hasActiveFiltersCount > 0}
            type="button"
            aria-expanded={showFilters}
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm
              transition-all whitespace-nowrap cursor-pointer
              ${
                showFilters || hasActiveFiltersCount > 0
                  ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40 text-[var(--text-primary)]'
                  : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-primary)]/50 hover:text-[var(--text-primary)]/70'
              }`}
          >
            <Filter
              size={18}
              className={
                showFilters || hasActiveFiltersCount > 0
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-primary)]/40'
              }
            />
            <span>Фильтры</span>
            {hasActiveFiltersCount > 0 && (
              <span
                className="w-5 h-5 rounded-full bg-[var(--accent)] text-white text-[15px]
                           font-bold flex items-center justify-center"
              >
                {hasActiveFiltersCount}
              </span>
            )}
          </button>

          {/* Роль (только для клиентов) */}
          {isCustomer && (
            <RoleDropdown
              value={projectRole}
              onChange={(v) => {
                setProjectRole(v);
                setPage(1);
              }}
            />
          )}
          <div className="project-views" role="group" aria-label="Вид проектов">
            {views.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" data-control data-active={view === id}
                aria-pressed={view === id}
                onClick={() => {
                  setView(id);
                  localStorage.setItem('desk.projects.view', id);
                }}>
                <Icon size={18} /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Панель фильтров */}
        {showFilters && (
          <div data-filter-panel
            className="rounded-xl border border-[var(--border-color)] p-3.5 space-y-3
                       animate-in fade-in slide-in-from-top-1 duration-200"
          >
            <div className="flex items-center justify-between">
              <span
                className="text-base font-semibold text-[var(--text-primary)]/40
                           uppercase tracking-widest"
              >
                Фильтрация
              </span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-base text-[var(--accent)] hover:text-[var(--accent-light)]
                             flex items-center gap-1 transition-colors"
                >
                  <X size={18} /> Сбросить
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 items-start">
              {/* Статус */}
              <FilterDropdown
                label="Статус"
                icon={<Filter size={16} />}
                options={STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                value={statusFilters[0] || ''}
                onChange={(v) => {
                  const val = v as string;
                  setStatusFilters(val ? [val as ProjectStatus] : []);
                  setPage(1);
                }}
                placeholder="Все статусы"
              />

              {/* Контрагент — только для саппорта/админов */}
              {!isCustomerOrAdmin && (
                <div className="sm:col-span-2 xl:col-span-2">
                  <CounterpartyFilter
                    value={counterpartyFilter}
                    options={counterparties}
                    onChange={(id) => {
                      setCounterpartyFilter(id);
                      setPage(1);
                    }}
                    onClear={() => {
                      setCounterpartyFilter('');
                      setPage(1);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Активные фильтры */}
        {hasFilters && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-base text-[var(--text-primary)]/40 flex items-center gap-1.5">
              <Filter size={14} /> Фильтры:
            </span>

            {debouncedSearch && (
              <FilterTag
                label={`«${debouncedSearch}»`}
                icon={<Search size={14} />}
                onRemove={() => setSearch('')}
              />
            )}

            {isCustomer && projectRole !== 'all' && (
              <FilterTag
                label={ROLE_OPTIONS.find((o) => o.value === projectRole)?.label || ''}
                icon={<Filter size={14} />}
                colorClass="bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/15"
                onRemove={() => {
                  setProjectRole('all');
                  setPage(1);
                }}
              />
            )}

            {statusFilters.map((s) => {
              const opt = STATUS_OPTIONS.find((o) => o.value === s);
              return (
                <FilterTag
                  key={s}
                  label={opt?.label || s}
                  icon={<Filter size={14} />}
                  colorClass="bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/15"
                  onRemove={() => setStatusFilters((prev) => prev.filter((x) => x !== s))}
                />
              );
            })}

            {counterpartyFilter && (
              <FilterTag
                label={counterparties.find((c) => c.id === counterpartyFilter)?.name || 'Контрагент'}
                icon={<Building2 size={14} />}
                onRemove={() => setCounterpartyFilter('')}
              />
            )}

            <button
              onClick={resetFilters}
              className="text-base text-[var(--accent)]/60 hover:text-[var(--accent)] transition-colors ml-1"
            >
              Сбросить
            </button>
          </div>
        )}
      </div>
      {failed ? (
        <div role="alert" className="py-12 text-center">
          Не удалось загрузить проекты.
          <button onClick={() => setRetry((n) => n + 1)} className="ml-2 underline">
            Повторить
          </button>
        </div>
      ) : loading && view === 'list' ? (
        <div className="project-list" role="status" aria-label="Загрузка проектов">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-20 border-b border-[var(--border-color)] p-5 motion-safe:animate-pulse">
              <div className="project-skeleton w-2/3" />
            </div>
          ))}
        </div>
      ) : loading ? (
        <div className="project-grid" role="status" aria-label="Загрузка проектов">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="project-tile h-52 motion-safe:animate-pulse">
              <div className="h-6 w-6 rounded bg-[var(--hover-3)]" />
              <div className="mt-6 h-5 w-3/4 rounded bg-[var(--hover-3)]" />
              <div className="mt-3 h-3 w-1/2 rounded bg-[var(--hover-2)]" />
              <div className="project-skeleton mt-auto" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          search={search}
          isCustomer={isCustomer}
          canCreate={canCreateProject}
        />
      ) : (
        <>
          <ProjectGrid
            view={view}
            projects={projects}
            companies={counterparties}
            showTasks={canViewTasks(user)}
            customerId={isCustomerOrAdmin ? (account?.id ?? account?.user_id) : undefined}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-4 border-t border-[var(--border-color)]">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-color)]
                           hover:bg-[var(--hover-2)] disabled:opacity-40 disabled:cursor-not-allowed
                           text-[var(--text-primary)] text-base transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Назад
              </button>

              <div className="flex items-center gap-1.5">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                  if (pageNum > totalPages) return null;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={`w-10 h-10 rounded-xl text-base font-medium transition-all
                        ${
                          pageNum === page
                            ? 'bg-[var(--accent)] text-white shadow-lg shadow-red-700/20'
                            : 'text-[var(--text-secondary)] border border-[var(--border-color)] hover:bg-[var(--hover-2)]'
                        }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-color)]
                           hover:bg-[var(--hover-2)] disabled:opacity-40 disabled:cursor-not-allowed
                           text-[var(--text-primary)] text-base transition-colors"
              >
                Вперёд <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
