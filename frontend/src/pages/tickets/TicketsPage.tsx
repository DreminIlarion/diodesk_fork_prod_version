import { TicketReport } from './ui/TicketReport';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { BarChart3 } from 'lucide-react';
import { Pagination } from '@/shared/ui/Pagination';
import { useAuthStore } from '@/entities/session/model/authStore';
import { DateField } from '@/shared/ui/DateField';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ActionButton } from '@/shared/ui/ActionButton';
import './ui/ticketList.css';
import { UserRoundCheck, PenLine, MessagesSquare, ClipboardCheck, Plus, Search, Loader2, Clock, AlertTriangle,
  CheckCircle2, Calendar, X, SlidersHorizontal, Ticket, LayoutGrid, List } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTicketsModel } from './model/useTicketsModel';
import { StatCard } from '@/shared/ui/StatCard';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, TICKET_TYPES } from './model/config';
import { FilterTag } from '@/shared/ui/FilterTag';
import { EmptyState } from './ui/EmptyState';
import { TicketsKanbanColumns } from './ui/TicketsKanbanColumns';
import { TableHeader } from './ui/TableHeader';
import { TicketRow } from './ui/TicketRow';

/* ═══ ОСНОВНОЙ КОМПОНЕНТ ═══ */
export default function TicketsPage() {
  const accountId = useAuthStore(s => s.user?.id || s.user?.user_id);
  return accountId ? <TicketCatalog key={accountId}/> : null;
}

function TicketCatalog() {
  const [report,setReport] = useEntryState('tickets-analysis',false);
  const {
    failed, initialLoad, isClientUser, totalItems, navigate, stats, resetFilters,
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
    boardInnerRef, boardHasMore, loadMoreBoard, boardLoadingMore,
    boardScrollWidth, boardViewportWidth, fixedBoardScrollbarStyle, bottomTrackRef,
    handleScrollbarTrackClick, handleScrollbarPointerDown, handleScrollbarPointerMove,
    handleScrollbarPointerUp, scrollbarThumbPercentRef, showAssigneeCol,
    showReporterCol, loadTickets, saveScrollState, highlightTicketId, totalPages,
    handlePageChange, page
  } = useTicketsModel();
  const uid = useAuthStore(s=>s.user?.id || s.user?.user_id);
  const localDay = (daysAgo:number) => {
    const d = new Date();
    d.setDate(d.getDate()-daysAgo);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const fresh = statusFilter.length === 1 && statusFilter[0] === 'new';
  const progress = statusFilter.length === 2 && statusFilter.includes('in_progress') && statusFilter.includes('open');
  const summary = viewMode === 'board' ? 'На доске '+shownTickets.length+' из '+totalItems
    : totalItems ? 'Показаны '+((page-1)*9+1)+'–'+((page-1)*9+shownTickets.length)+' из '+totalItems : 'Совпадений нет';

  /* ═══ RENDER ═══ */

  if (initialLoad) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-[var(--accent)] animate-spin" />
      </div>
    );
  }



  return (
    <div className="desk-section tl-page">
      <SectionHeader title={isClientUser ? 'Мои заявки' : 'Заявки'} subtitle={isClientUser ? "Обращения и ответы поддержки" : "Обращения клиентов и внутренние заявки"}>
        <ActionButton onClick={() => navigate('/tickets/new', { state: { ticketOrigin: true } })}>
          <Plus size={18}/>Создать заявку
        </ActionButton>
      </SectionHeader>
      <div className="tr-switch" role="group" aria-label="Раздел заявок">
        <button aria-pressed={!report} onClick={()=>setReport(false)}><Ticket size={16}/>Заявки</button>
        <button aria-pressed={report} onClick={()=>setReport(true)}><BarChart3 size={16}/>Аналитика</button>
      </div>
      {report ? <TicketReport client={isClientUser}/> : <>

      {/* ── Stats ── */}
      <div className="section-stats">
        <StatCard
          label="Все заявки" active={!hasActiveFilters}
          value={stats?.total ?? '…'}
          icon={Ticket}
          color="text-[var(--text-secondary)]"
          bg="bg-[var(--hover-1)]"
          onClick={resetFilters}
        />
        <StatCard
          label="Новые" active={fresh}
          value={stats?.new ?? '…'}
          icon={Clock}
          color="text-[var(--status-new-text)]"
          bg="bg-[var(--status-new-bg)]"
          onClick={() => handleStatClick('new')}
        />
        <StatCard
          label="В работе" active={progress}
          value={stats?.in_progress ?? '…'}
          icon={CheckCircle2}
          color="text-[var(--status-progress-text)]"
          bg="bg-[var(--status-progress-bg)]"
          onClick={() => handleStatClick('in_progress')}
        />
        <StatCard
          label="Критические" active={priorityFilter==='critical'}
          value={stats?.critical ?? '…'}
          icon={AlertTriangle}
          color="text-[var(--priority-critical-text)]"
          bg="bg-[var(--priority-critical-bg)]"
          onClick={() => handleStatClick('critical')}
        />
      </div>

      <section className="tl-controls" aria-label="Поиск и фильтры">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/40 pointer-events-none" />
          <input
            type="text"
            placeholder="Название или номер заявки" aria-label="Поиск по теме или номеру заявки"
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

        <button data-control aria-expanded={showFilters} data-active={activeFiltersCount > 0}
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

      <div className="tl-quick flex flex-wrap gap-2" aria-label="Быстрые фильтры">
        {uid && showAssigneeFilter && <button className="work-choice" aria-pressed={assigneeFilter===uid}
          onClick={()=>setAssigneeFilter(assigneeFilter===uid?'':uid)}><UserRoundCheck size={16}/>Назначены мне</button>}
        {uid && showReporterFilter && <button className="work-choice" aria-pressed={reporterFilter===uid}
          onClick={()=>setReporterFilter(reporterFilter===uid?'':uid)}><PenLine size={16}/>Я автор</button>}
        {(['waiting','pending_approval'] as const).map(value=>
          <button key={value} className="work-choice" aria-pressed={statusFilter.includes(value)}
            onClick={()=>setStatusFilter(statusFilter.includes(value)?statusFilter.filter(s=>s!==value):[...statusFilter,value])}>
            {value==='waiting'?<MessagesSquare size={16}/>:<ClipboardCheck size={16}/>}{getStatusLabel(value)}
          </button>)}
        {hasActiveFilters && <button className="work-choice" onClick={resetFilters}><X size={14}/>Сбросить всё</button>}
      </div>
      {showFilters && (
        <div data-filter-panel className="rounded-xl border border-[var(--border-color)] p-3.5 space-y-3
                        animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="flex items-center justify-between">
            <strong>Уточнить выборку</strong>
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
              options={TICKET_TYPES.map(t => ({ value: t.value, label: t.label, color: t.badge }))}
              value={typeFilter}
              onChange={v => setTypeFilter(v as string)}
              placeholder="Все типы"
            />

            <div className="col-span-full work-muted border-t border-[var(--border-color)] pt-3">Проект и участники</div>
            {showCounterpartyFilter && (
              <FilterDropdown
                label="Контрагент"
                options={counterpartyOptions}
                value={counterpartyFilter}
                onChange={v => {setCounterpartyFilter(v as string);setProjectFilter([]);setStageFilter([])}}
                placeholder="Все контрагенты"
                searchable
                loading={loadingCounterparties}
              />
            )}

            <FilterDropdown
              label="Проект"
              options={projectOptions}
              value={projectFilter}
              onChange={v => {setProjectFilter(Array.isArray(v) ? v : [v]);setStageFilter([])}}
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

            <div className="col-span-full work-row border-t border-[var(--border-color)] pt-3">
              <div className="flex gap-2 flex-wrap">
                {[1,7,30].map(n=><button key={n} className="work-choice" aria-pressed={dateFrom===localDay(n-1)&&dateTo===localDay(0)}
                  onClick={()=>{setDateFrom(localDay(n-1));setDateTo(localDay(0))}}>{n===1?'Сегодня':'За '+n+' дней'}</button>)}
              </div>
              <button className="work-choice" onClick={()=>setShowFilters(false)}>Свернуть фильтры</button>
            </div>
            <div className="sm:col-span-2 xl:col-span-2">
              <label className="text-sm text-[var(--text-primary)]/50 mb-1.5 block font-medium">
                Дата создания
              </label>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <DateField label="Создана с" value={dateFrom} max={dateTo}
                  onChange={date => setDateFrom(date)} />
                <span className="text-[var(--text-muted)] text-sm shrink-0">—</span>
                <DateField label="Создана по" value={dateTo} min={dateFrom}
                  onChange={date => setDateTo(date)} />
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
              onRemove={() => {setProjectFilter(projectFilter.filter(f => f !== p));setStageFilter([])}} />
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

        </div>
      )}

      </section>
      <div className="tl-summary" role="status">
        <strong>{hasActiveFilters?'Результаты отбора':viewMode==='board'?'Доска заявок':'Все заявки'}</strong>
        <span>{loading?'Обновляем…':summary}</span>
        {viewMode==='list' && totalPages>1 && !loading && <span>Страница {page} из {totalPages}</span>}
      </div>
      {/* ── Content ── */}
      {failed && <div role="alert">Не удалось загрузить заявки.{' '}
        <button className="underline" onClick={() => void loadTickets()}>Повторить</button>
      </div>}
      {failed && !shownTickets.length ? null : shownTickets.length === 0 && !loading ? (
        <EmptyState
          onReset={resetFilters}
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
                    tickets={shownTickets} showAssignee={showAssigneeCol} showReporter={showReporterCol}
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
            <div className="desk-surface ticket-table rounded-xl border border-[var(--border-color)] relative overflow-visible">
              <TableHeader showAssigneeCol={showAssigneeCol || showReporterCol} />
              <div className="tl-results">
                {shownTickets.map(ticket => (
                  <TicketRow
                    key={ticket.id}
                    ticket={ticket}
                    showAssignee={showAssigneeCol}
                    showReporter={showReporterCol}
                    onNavigate={(id) => saveScrollState(id)}
                    highlighted={highlightTicketId === ticket.id}
                  />
                ))}
              </div>
            </div>

            <Pagination page={page} totalPages={totalPages} onChange={handlePageChange} label="Страницы заявок" />
          </>
        )
      ) : null}
      </>}
    </div>
  );
}
