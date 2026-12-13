import { StatCard } from '@/shared/ui/StatCard';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import {
  Plus,
  Search,
  Building2,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Users,
  GitBranch,
  Check,
  X,
  Filter,
} from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useCounterpartiesModel } from './model/useCounterpartiesModel';
import { FilterDropdown } from './ui/FilterDropdown';
import { TYPE_OPTIONS } from './model/config';
import { CounterpartyList } from './ui/CounterpartyList';

/* ──────────────
   MAIN COMPONENT
   ────────────── */
export default function CounterpartiesPage() {
  const model = useCounterpartiesModel();
  const {
    initialLoad,
    totalItems,
    navigate,
    isSearchMode,
    counterparties,
    headCompanies,
    visibleBranchesCount,
    visibleActiveCount,
    quickFilter,
    handleQuickFilter,
    search,
    setSearch,
    debouncedSearch,
    typeFilter,
    setTypeFilter,
    hasFilters,
    setQuickFilter,
    resetFilters,
    filteredCompanies,
    loading,
    scanProgress,
    totalPages,
    setPage,
    page,
  } = model;

  /* ── Initial loading ──────────────────────────────────────────────── */

  if (initialLoad) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-[var(--accent)] animate-spin" />
      </div>
    );
  }

  /* ── Render ── */

  return (
    <div className="desk-section">
      <SectionHeader
        title="Контрагенты"
        count={totalItems}
        subtitle="Управление компаниями и подразделениями"
      >
        <ActionButton onClick={() => navigate('/counterparties/new')}>
          <Plus size={18} />
          Добавить контрагента
        </ActionButton>
      </SectionHeader>

      {/* Stats */}
      <div className="section-stats">
        {[
          {
            key: 'all' as const,
            label: isSearchMode ? 'Загружено' : 'На странице',
            value: counterparties.length,
            icon: Building2,
          },
          {
            key: 'head' as const,
            label: 'Головные',
            value: headCompanies.length,
            icon: Users,
          },
          {
            key: 'branches' as const,
            label: 'Подразделения',
            value: visibleBranchesCount,
            icon: GitBranch,
          },
          {
            key: 'active' as const,
            label: 'Активные',
            value: visibleActiveCount,
            icon: Check,
          },
        ].map((stat) => (
          <StatCard
            key={stat.key}
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
            onClick={() => handleQuickFilter(stat.key)}
            active={quickFilter === stat.key}
          />
        ))}
      </div>
      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-col xl:flex-row gap-3">
          <div className="flex-1 relative xl:self-end">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-primary)]/40 pointer-events-none" />
            <input
              type="text"
              placeholder="Поиск контрагентов"
              aria-label="Поиск по названию, ИНН, email или подразделению"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="section-search"
            />

            {search && search !== debouncedSearch && (
              <Loader2 className="absolute right-10 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-[var(--accent)]/60" />
            )}

            {search && search === debouncedSearch && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-md
                           text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60 hover:bg-[var(--hover-2)] transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="w-full xl:w-[260px]">
            <FilterDropdown
              label="Тип контрагента"
              icon={<Filter className="w-4 h-4" />}
              options={TYPE_OPTIONS.map((t) => ({
                value: t.value,
                label: t.label,
                icon: t.icon,
              }))}
              value={typeFilter}
              onChange={setTypeFilter}
              placeholder="Все типы"
              searchable
            />
          </div>
        </div>

        {hasFilters && (
          <div className="glass-card rounded-xl border border-[var(--border-color)] p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-[var(--text-primary)]/35">Фильтры:</span>

                {search && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
                                   bg-[var(--hover-2)] text-[var(--text-primary)]/75 border border-[var(--border-color)]"
                  >
                    <Search size={14} />«{search}»
                    <span
                      onClick={() => setSearch('')}
                      className="cursor-pointer text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60"
                    >
                      <X size={14} />
                    </span>
                  </span>
                )}

                {typeFilter && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
                                   bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/15"
                  >
                    {TYPE_OPTIONS.find((t) => t.value === typeFilter)?.label}
                    <span
                      onClick={() => setTypeFilter('')}
                      className="cursor-pointer text-[var(--accent)]/60 hover:text-[var(--accent)]"
                    >
                      <X size={14} />
                    </span>
                  </span>
                )}

                {quickFilter !== 'all' && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
                   bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/15"
                  >
                    {quickFilter === 'head' && 'Головные'}
                    {quickFilter === 'branches' && 'Подразделения'}
                    {quickFilter === 'active' && 'Активные'}
                    <span
                      onClick={() => setQuickFilter('all')}
                      className="cursor-pointer text-[var(--accent)]/60 hover:text-[var(--accent)]"
                    >
                      <X size={14} />
                    </span>
                  </span>
                )}

                <button
                  onClick={resetFilters}
                  className="text-sm text-[var(--text-primary)]/35 hover:text-[var(--text-primary)]/60 transition-colors ml-1"
                >
                  Сбросить всё
                </button>
              </div>

              <div className="text-sm text-[var(--text-primary)]/45 flex items-center gap-2">
                <span>
                  Найдено:{' '}
                  <span className="text-[var(--text-primary)] font-semibold">{filteredCompanies.length}</span>
                </span>
                {loading && isSearchMode && scanProgress && (
                  <span className="text-[var(--text-primary)]/40">
                    · Поиск по базе {scanProgress.loaded}/{scanProgress.total}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* List */}
      {filteredCompanies.length === 0 && !loading ? (
        <div className="glass-card rounded-2xl border border-[var(--border-color)] p-16 text-center">
          <Building2 className="w-16 h-16 text-[var(--text-primary)]/10 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-[var(--text-primary)] mb-2">Нет контрагентов</h3>
          <p className="text-base text-[var(--text-primary)]/50 mb-6">
            {hasFilters ? 'Попробуйте изменить параметры поиска' : 'Добавьте первого контрагента'}
          </p>
          {!hasFilters && (
            <button
              onClick={() => navigate('/counterparties/new')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent)]
                         text-[var(--text-primary)] text-base font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Добавить контрагента
            </button>
          )}
        </div>
      ) : (
        <CounterpartyList model={model} />
      )}

      {/* Pagination only in normal mode */}
      {!isSearchMode && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card border border-[var(--border-color)]
                       hover:bg-[var(--hover-3)] disabled:opacity-40 disabled:cursor-not-allowed
                       text-base text-[var(--text-primary)] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Назад
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              if (pageNum > totalPages) return null;

              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`w-10 h-10 rounded-xl text-base font-medium transition-colors ${
                    pageNum === page
                      ? 'bg-[var(--accent)] text-white'
                      : 'glass-card text-[var(--text-primary)]/60 border border-[var(--border-color)] hover:bg-[var(--hover-3)]'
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
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card border border-[var(--border-color)]
                       hover:bg-[var(--hover-3)] disabled:opacity-40 disabled:cursor-not-allowed
                       text-base text-[var(--text-primary)] transition-colors"
          >
            Вперёд
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
