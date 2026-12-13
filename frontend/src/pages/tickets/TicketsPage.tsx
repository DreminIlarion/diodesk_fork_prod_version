import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ActionButton } from '@/shared/ui/ActionButton';
import { TicketKanbanCard } from './ui/TicketKanbanCard';
import { Plus, Search, ChevronRight, ChevronLeft, Loader2, Clock, AlertTriangle,
  CheckCircle2, Calendar, X, SlidersHorizontal, Ticket, LayoutGrid, List } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTicketsModel } from './model/useTicketsModel';
import { StatCard } from '@/shared/ui/StatCard';
import { FilterDropdown } from './ui/FilterDropdown';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, TICKET_TYPES } from './model/config';
import { FilterTag } from './ui/FilterTag';
import { EmptyState } from './ui/EmptyState';
import { TicketsKanbanColumns } from './ui/TicketsKanbanColumns';
import { TableHeader } from './ui/TableHeader';
import { TicketRow } from './ui/TicketRow';

/* ═══ ОСНОВНОЙ КОМПОНЕНТ ═══ */
export default function TicketsPage() {
  const {
    initialLoad, isClientUser, totalItems, navigate, stats, resetFilters,
    handleStatClick, search, setSearch, loading, setDebouncedSearch, setShowFilters,
    showFilters, activeFiltersCount, setViewMode, viewMode, setPage, hasActiveFilters,
    statusFilter, setStatusFilter, priorityFilter, setPriorityFilter, typeFilter,
    setTypeFilter, showCounterpartyFilter, counterpartyOptions, counterpartyFilter,
    setCounterpartyFilter, loadingCounterparties, projectOptions, projectFilter,
    setProjectFilter, loadingProjects, stageOptions, stageFilter, setStageFilter,
    loadingStages, showAssigneeFilter, userOptions, assigneeFilter, setAssigneeFilter,
    loadingUsers, showReporterFilter, reporterFilter, setReporterFilter, dateFrom,
    setDateFrom, dateTo, setDateTo, debouncedSearch, getStatusLabel, getStatusColor,
    getPriorityLabel, getPriorityColor, getTypeColor, counterparties, projects,
    projectStages, users, shownTickets, hasFilters, boardScrollRef, handleBoardScroll,
    boardInnerRef, reloadBoard, boardHasMore, loadMoreBoard, boardLoadingMore,
    boardScrollWidth, boardViewportWidth, fixedBoardScrollbarStyle, bottomTrackRef,
    handleScrollbarTrackClick, handleScrollbarPointerDown, handleScrollbarPointerMove,
    handleScrollbarPointerUp, scrollbarThumbPercentRef, showAssigneeCol,
    showReporterCol, loadTickets, saveScrollState, highlightTicketId, totalPages,
    handlePageChange, page
  } = useTicketsModel();
  /* ═══ RENDER ═══ */

  if (initialLoad) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-[var(--accent)] animate-spin" />
      </div>
    );
  }



  return (
    <div className="desk-section">
      <SectionHeader title={isClientUser ? 'Мои заявки' : 'Заявки'} count={totalItems} subtitle="Управление обращениями">
        <ActionButton onClick={() => navigate('/tickets/new', { state: { ticketOrigin: true } })}>
          <Plus size={18}/>Создать заявку
        </ActionButton>
      </SectionHeader>

      {/* ── Stats ── */}
      <div className="section-stats">
        <StatCard
          label="Всего"
          value={stats.total}
          icon={Ticket}
          color="text-[var(--text-secondary)]"
          bg="bg-[var(--hover-1)]"
          onClick={resetFilters}
        />
        <StatCard
          label="Новых"
          value={stats.new}
          icon={Clock}
          color="text-[var(--status-new-text)]"
          bg="bg-[var(--status-new-bg)]"
          onClick={() => handleStatClick('new')}
        />
        <StatCard
          label="В работе"
          value={stats.in_progress}
          icon={CheckCircle2}
          color="text-[var(--status-progress-text)]"
          bg="bg-[var(--status-progress-bg)]"
          onClick={() => handleStatClick('in_progress')}
        />
        <StatCard
          label="Критических"
          value={stats.critical}
          icon={AlertTriangle}
          color="text-[var(--priority-critical-text)]"
          bg="bg-[var(--priority-critical-bg)]"
          onClick={() => handleStatClick('critical')}
        />
      </div>

      {/* ── Search + Filters toggle ── */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/40 pointer-events-none" />
          <input
            type="text"
            placeholder="Поиск заявок" aria-label="Поиск по теме или номеру заявки"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="section-search"
          />
          {search && !loading && (
            <button type="button"
              onClick={() => { setSearch(''); setDebouncedSearch(''); }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-md
                         text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60
                         hover:bg-[var(--hover-2)] transition-colors">
              <X size={18} />
            </button>
          )}
        </div>

        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-base
            transition-all whitespace-nowrap cursor-pointer
            ${showFilters || activeFiltersCount > 0
              ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40 text-[var(--text-primary)]'
              : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-primary)]/50 hover:text-[var(--text-primary)]/70'
            }`}
        >
          <SlidersHorizontal size={18}
            className={showFilters || activeFiltersCount > 0
              ? 'text-[var(--accent)]'
              : 'text-[var(--text-primary)]/40'} />
          <span>Фильтры</span>
          {activeFiltersCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-[var(--accent)] text-white text-[15px]
                             font-bold flex items-center justify-center">
              {activeFiltersCount}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-base transition-all whitespace-nowrap
      ${viewMode === 'list'
                ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40 text-[var(--text-primary)]'
                : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-primary)]/50 hover:text-[var(--text-primary)]/70'
              }`}
          >
            <List size={18} className={viewMode === 'list' ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]/40'} />
            Список
          </button>

          <button
            onClick={() => { setPage(1); setViewMode('board'); }}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-base transition-all whitespace-nowrap
      ${viewMode === 'board'
                ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40 text-[var(--text-primary)]'
                : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-primary)]/50 hover:text-[var(--text-primary)]/70'
              }`}
          >
            <LayoutGrid size={18} className={viewMode === 'board' ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]/40'} />
            Доска
          </button>
        </div>
      </div>

      {/* ── Filters Panel ── */}
      {showFilters && (
        <div className="rounded-xl border border-[var(--border-color)] p-3.5 space-y-3
                        animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-[var(--text-primary)]/40
                             uppercase tracking-widest">
              Фильтрация
            </span>
            {hasActiveFilters && (
              <button onClick={resetFilters}
                className="text-base text-[var(--accent)] hover:text-[var(--accent-light)]
                           flex items-center gap-1 transition-colors">
                <X size={18} /> Сбросить
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 items-start">
            <FilterDropdown
              label="Статус"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={v => setStatusFilter(Array.isArray(v) ? v : [v])}
              placeholder="Все статусы"
              multiple
            />

            <FilterDropdown
              label="Приоритет"
              options={PRIORITY_OPTIONS}
              value={priorityFilter}
              onChange={v => setPriorityFilter(v as string)}
              placeholder="Все приоритеты"
            />

            <FilterDropdown
              label="Тип заявки"
              options={TICKET_TYPES.map(t => ({ value: t.value, label: t.label }))}
              value={typeFilter}
              onChange={v => setTypeFilter(v as string)}
              placeholder="Все типы"
            />

            {showCounterpartyFilter && (
              <FilterDropdown
                label="Контрагент"
                options={counterpartyOptions}
                value={counterpartyFilter}
                onChange={v => setCounterpartyFilter(v as string)}
                placeholder="Все контрагенты"
                searchable
                loading={loadingCounterparties}
              />
            )}

            <FilterDropdown
              label="Проект"
              options={projectOptions}
              value={projectFilter}
              onChange={v => setProjectFilter(Array.isArray(v) ? v : [v])}
              placeholder="Все проекты"
              searchable
              multiple
              loading={loadingProjects}
            />

            {projectFilter.length > 0 && (
              <FilterDropdown
                label="Этап"
                options={stageOptions}
                value={stageFilter}
                onChange={v => setStageFilter(Array.isArray(v) ? v : [v])}
                placeholder="Все этапы"
                searchable
                multiple
                loading={loadingStages}
              />
            )}

            {showAssigneeFilter && (
              <FilterDropdown
                label="Исполнитель"
                options={userOptions}
                value={assigneeFilter}
                onChange={v => setAssigneeFilter(v as string)}
                placeholder="Все исполнители"
                searchable
                loading={loadingUsers}
              />
            )}

            {showReporterFilter && (
              <FilterDropdown
                label="Автор"
                options={userOptions}
                value={reporterFilter}
                onChange={v => setReporterFilter(v as string)}
                placeholder="Все авторы"
                searchable
                loading={loadingUsers}
              />
            )}

            <div className="sm:col-span-2 xl:col-span-2">
              <label className="text-sm text-[var(--text-primary)]/50 mb-1.5 block font-medium">
                Дата создания
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[var(--border-color)]
                             bg-[var(--hover-1)] text-[var(--text-primary)] text-sm
                             focus:outline-none focus:border-[var(--accent)]/40"
                />
                <span className="text-[var(--text-muted)] text-sm shrink-0">—</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={e => setDateTo(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[var(--border-color)]
                             bg-[var(--hover-1)] text-[var(--text-primary)] text-sm
                             focus:outline-none focus:border-[var(--accent)]/40"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Active Filter Tags ── */}
      {hasActiveFilters && (
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-base text-[var(--text-primary)]/40 flex items-center gap-1.5">
            <SlidersHorizontal size={18} /> Фильтры:
          </span>

          {debouncedSearch && (
            <FilterTag label={`«${debouncedSearch}»`} icon={<Search size={12} />}
              onRemove={() => { setSearch(''); setDebouncedSearch(''); }} />
          )}
          {statusFilter.map(s => (
            <FilterTag key={s} label={getStatusLabel(s)}
              colorClass={`${getStatusColor(s)} border`}
              onRemove={() => setStatusFilter(statusFilter.filter(f => f !== s))} />
          ))}
          {priorityFilter && (
            <FilterTag label={getPriorityLabel(priorityFilter)}
              colorClass={`${getPriorityColor(priorityFilter)} border`}
              onRemove={() => setPriorityFilter('')} />
          )}
          {typeFilter && (
            <FilterTag label={typeFilter}
              colorClass={`${getTypeColor(typeFilter)} border`}
              onRemove={() => setTypeFilter('')} />
          )}
          {showCounterpartyFilter && counterpartyFilter && (
            <FilterTag
              label={counterparties.find(c => c.id === counterpartyFilter)?.name || 'Контрагент'}
              onRemove={() => setCounterpartyFilter('')} />
          )}
          {projectFilter.map(p => (
            <FilterTag key={p}
              label={projects.find(proj => proj.id === p)?.name || 'Проект'}
              onRemove={() => setProjectFilter(projectFilter.filter(f => f !== p))} />
          ))}

          {stageFilter.map(s => (
            <FilterTag key={s}
              label={projectStages.find(st => st.id === s)?.name || 'Этап'}
              onRemove={() => setStageFilter(stageFilter.filter(f => f !== s))} />
          ))}
          {showAssigneeFilter && assigneeFilter && (
            <FilterTag
              label={users.find(u => u.id === assigneeFilter)?.full_name || 'Исполнитель'}
              onRemove={() => setAssigneeFilter('')} />
          )}
          {showReporterFilter && reporterFilter && (
            <FilterTag
              label={users.find(u => u.id === reporterFilter)?.full_name || 'Автор'}
              onRemove={() => setReporterFilter('')} />
          )}
          {dateFrom && dateTo && (
            <FilterTag
              label={`${new Date(dateFrom).toLocaleDateString('ru-RU')} — ${new Date(dateTo).toLocaleDateString('ru-RU')}`}
              icon={<Calendar size={12} />}
              onRemove={() => { setDateFrom(''); setDateTo(''); }} />
          )}
          {dateFrom && !dateTo && (
            <FilterTag label={`С ${new Date(dateFrom).toLocaleDateString('ru-RU')}`}
              icon={<Calendar size={12} />} onRemove={() => setDateFrom('')} />
          )}
          {!dateFrom && dateTo && (
            <FilterTag label={`По ${new Date(dateTo).toLocaleDateString('ru-RU')}`}
              icon={<Calendar size={12} />} onRemove={() => setDateTo('')} />
          )}
          <button onClick={resetFilters}
            className="text-base text-[var(--accent)]/60 hover:text-[var(--accent)]
                       transition-colors ml-1">
            Сбросить
          </button>
        </div>
      )}

      {/* ── Loading ── */}
      {loading && !initialLoad && (
        <div className="flex justify-center py-2">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--hover-1)]
                          border border-[var(--border-color)]">
            <Loader2 size={18} className="text-[var(--accent)] animate-spin" />
            <span className="text-base text-[var(--text-muted)]">Загрузка...</span>
          </div>
        </div>
      )}

      {/* ── Content ── */}
      {shownTickets.length === 0 && !loading ? (
        <EmptyState
          hasFilters={hasFilters}
          hasSearch={!!debouncedSearch}
          onCreateClick={() => navigate('/tickets/new', { state: { ticketOrigin: true } })}
        />
      ) : shownTickets.length > 0 ? (
        viewMode === 'board' ? (
          <>
            <div className="flex flex-col pb-6">
              <div
                ref={boardScrollRef}
                onScroll={handleBoardScroll}
                className="overflow-x-auto overflow-y-visible pb-12 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <div ref={boardInnerRef} className="flex gap-3 w-max min-w-full">
                  <TicketsKanbanColumns
                    tickets={shownTickets}
                    onTicketUpdated={reloadBoard}
                  />
                </div>
              </div>

              {boardHasMore && (
                <div className="flex justify-center pt-3 shrink-0">
                  <button
                    type="button"
                    onClick={loadMoreBoard}
                    disabled={boardLoadingMore}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card border border-[var(--border-color)]
                       text-[var(--text-primary)]/70 hover:bg-[var(--hover-2)] disabled:opacity-40"
                  >
                    {boardLoadingMore && <Loader2 size={18} className="animate-spin" />}
                    Показать ещё
                  </button>
                </div>
              )}
            </div>

            {/* ФИКСИРОВАННЫЙ СКРОЛЛБАР ВНИЗУ ЭКРАНА */}
            {boardScrollWidth > boardViewportWidth + 2 &&
              createPortal(
                <div style={fixedBoardScrollbarStyle} className="px-1">
                  <div
                    ref={bottomTrackRef}
                    onClick={handleScrollbarTrackClick}
                    className="relative h-3 rounded-full bg-[var(--hover-2)] border border-[var(--border-color)] cursor-pointer select-none"
                  >
                    <div
                      data-scroll-thumb="true"
                      onPointerDown={handleScrollbarPointerDown}
                      onPointerMove={handleScrollbarPointerMove}
                      onPointerUp={handleScrollbarPointerUp}
                      onPointerCancel={handleScrollbarPointerUp}
                      className="absolute top-[1px] bottom-[1px] left-0 rounded-full bg-[var(--text-primary)]/20 cursor-grab active:cursor-grabbing touch-none will-change-transform"
                      style={{
                        width: `${scrollbarThumbPercentRef.current}%`,
                        transform: 'translateX(0px)',
                      }}
                    />
                  </div>
                </div>,
                document.body
              )}
          </>
        ) : (
          <>
            {/* Desktop */}
            <div className="hidden lg:block rounded-xl border border-[var(--border-color)] relative overflow-visible">
              <TableHeader showAssigneeCol={showAssigneeCol || showReporterCol} />
              <div className="divide-y divide-[var(--border-color)]/40 px-1 py-1">
                {shownTickets.map(ticket => (
                  <TicketRow
                    key={ticket.id}
                    ticket={ticket}
                    showAssignee={showAssigneeCol}
                    showReporter={showReporterCol}
                    onTicketUpdated={loadTickets}
                    onNavigate={(id) => saveScrollState(id)}
                    highlighted={highlightTicketId === ticket.id}
                  />
                ))}
              </div>
            </div>

            {/* Mobile */}
            <div className="lg:hidden space-y-2">
              {shownTickets.map(ticket => (
                <TicketKanbanCard key={ticket.id} ticket={ticket} onTicketUpdated={loadTickets}
                  onNavigate={saveScrollState} showStatus />
              ))}
            </div>

            {/* Pagination только для списка */}
            {totalPages > 1 && (
              <div className="section-pagination flex items-center justify-center gap-2 pt-4 border-t border-[var(--border-color)]">
                <button
                  onClick={() => handlePageChange(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card
                 border border-[var(--border-color)] hover:bg-[var(--hover-2)]
                 disabled:opacity-40 disabled:cursor-not-allowed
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
                        onClick={() => handlePageChange(pageNum)}
                        className={`w-10 h-10 rounded-xl text-base font-medium transition-colors
              ${pageNum === page
                            ? 'bg-[var(--accent)] text-white'
                            : 'glass-card text-[var(--text-primary)]/60 border border-[var(--border-color)] hover:bg-[var(--hover-2)]'
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card
                 border border-[var(--border-color)] hover:bg-[var(--hover-2)]
                 disabled:opacity-40 disabled:cursor-not-allowed
                 text-[var(--text-primary)] text-base transition-colors"
                >
                  Вперёд <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )
      ) : null}
    </div>
  );
}
