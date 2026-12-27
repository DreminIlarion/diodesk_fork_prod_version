import './taskPriority.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ArrowLeft, Plus, Search, Filter, Loader2, X, Check, RefreshCw, Layers } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { useTasksModel } from '../model/useTasksModel';
import { PRI_LIST, COL_ORDER, CM, ST_LABEL } from '../model/config';

export function TasksToolbar({ model }: { model: ReturnType<typeof useTasksModel> }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const {
    loading,
    total,
    done,
    refreshing,
    q,
    setQ,
    setSf,
    hf,
    sf,
    setFp,
    fp,
    setFo,
    fo,
    setFilter,
    setShowStatusFilter,
    visibleStatuses,
    showStatusFilter,
    setVisibleStatuses,
    fetchBoard,
    createTask,
    statusCounts,
    hiddenCount,
    viewMode,
  } = model;

  return (
    <>
      <SectionHeader
        title="Задачи"
        badge={state?.fromProject && <button type="button" className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm hover:bg-[var(--hover-2)]"
          onClick={() => navigate(-1)}><ArrowLeft size={16}/>К проекту</button>}
        subtitle={
          <>
            {loading ? (
              'Загрузка…'
            ) : (
              <span>
                {Math.max(total - done, 0)} активных · {done} завершено
              </span>
            )}
            {!loading && hiddenCount > 0 && viewMode !== 'analytics' && (
              <button
                type="button"
                className="underline underline-offset-4"
                onClick={() => setVisibleStatuses([...COL_ORDER])}
              >
                Скрыто · {hiddenCount} · Показать все
              </button>
            )}
            {refreshing && <Loader2 className="size-4 animate-spin" />}
          </>
        }
      >
        <button
          type="button"
          title="Обновить"
          aria-label="Обновить"
          onClick={() => fetchBoard()}
          disabled={refreshing || loading}
        >
          <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
        </button>
        <ActionButton onClick={() => createTask('backlog')}>
          <Plus size={18} />
          Новая задача
        </ActionButton>
      </SectionHeader>
      <div className="section-task-tools relative flex shrink-0 items-center gap-2 flex-wrap"
        onKeyDown={event => {
          if (event.key === 'Escape') {
            setSf(false);
            setShowStatusFilter(false);
          }
        }}>
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-primary)]/30" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Поиск задач"
            className="section-search"
          />
          {q && (
            <button
              onClick={() => setQ('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/30 hover:text-[var(--text-primary)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="relative">
          <button data-control aria-expanded={sf} data-active={hf}
            onClick={() => setSf((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
              hf
                ? 'bg-[var(--hover-3)] border-[var(--border-strong)] text-[var(--text-primary)]'
                : 'bg-[var(--hover-2)] border-[var(--border-color)] text-[var(--text-primary)]/60 hover:bg-[var(--hover-3)]'
            }`}
          >
            <Filter className="w-4 h-4" />
            Фильтры
            {hf && <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />}
          </button>
          {sf && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setSf(false)} />
              <div data-menu="filters" className="task-filter-menu absolute right-0 top-full mt-2 z-20 w-56 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg shadow-xl p-3 space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-2 text-sm font-medium">
                    <span>Приоритет · {fp.length || 'Все'}</span>
                    {!!fp.length && <button className="text-xs underline" onClick={()=>setFp([])}>Сбросить</button>}
                  </div>
                  <div className="priority-options">
                    {PRI_LIST.map((p) => {
                      return (
                        <button
                          key={p.value}
                          onClick={() =>
                            setFp((v) =>
                              v.includes(p.value) ? v.filter((x) => x !== p.value) : [...v, p.value],
                            )
                          }
                          className="task-priority" data-priority={p.value} aria-pressed={fp.includes(p.value)}>{p.label}</button>
                      );
                    })}
                  </div>
                </div>
                <div className="border-t border-[var(--border-color)] pt-2">
                  <button
                    onClick={() => setFo((v) => !v)}
                    className={`w-full flex items-center gap-2 py-1.5 px-2 rounded font-medium text-sm transition-colors ${
                      fo
                        ? 'text-[var(--accent)] bg-[var(--accent)]/5'
                        : 'text-[var(--text-primary)]/60 hover:bg-[var(--hover-2)]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded border flex items-center justify-center ${
                        fo ? 'bg-[var(--accent)] border-[var(--accent)]' : 'border-[var(--border-color)]'
                      }`}
                    >
                      {fo && <Check className="w-3 h-3 text-white" />}
                    </div>
                    Просроченные
                  </button>
                </div>
                {hf && (
                  <div className="border-t border-[var(--border-color)] pt-2">
                    <button
                      onClick={() => setFilter({ priorities: null, overdue: null })}
                      className="w-full text-center text-sm font-medium text-[var(--text-primary)] hover:underline"
                    >
                      Сбросить
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
        <div className="relative">
          <button data-control data-active={visibleStatuses.length < COL_ORDER.length}
            type="button"
            aria-expanded={showStatusFilter}
            onClick={() => setShowStatusFilter((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
              visibleStatuses.length < COL_ORDER.length
                ? 'bg-[var(--hover-3)] border-[var(--border-strong)] text-[var(--text-primary)]'
                : 'bg-[var(--hover-2)] border-[var(--border-color)] text-[var(--text-primary)]/60 hover:bg-[var(--hover-3)]'
            }`}
          >
            <Layers className="w-4 h-4" />
            Статусы
            {visibleStatuses.length < COL_ORDER.length && (
              <span className="text-xs">
                {visibleStatuses.length}/{COL_ORDER.length}
              </span>
            )}
          </button>

          {showStatusFilter && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowStatusFilter(false)} />
              <div data-menu="filters" className="task-filter-menu absolute right-0 top-full mt-2 z-20 w-72 max-h-[60vh] overflow-y-auto bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg shadow-xl p-3 space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-[var(--border-color)]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Показать
                  </span>
                  <button
                    type="button"
                    aria-pressed={visibleStatuses.length === COL_ORDER.length}
                    title={visibleStatuses.length === COL_ORDER.length ? 'Снять все отметки' : 'Выбрать все статусы'}
                    onClick={() => setVisibleStatuses(prev => prev.length === COL_ORDER.length ? [] : [...COL_ORDER])}
                    className="text-xs text-[var(--text-primary)] hover:underline"
                  >
                    Все
                  </button>
                </div>

                {COL_ORDER.map((status) => {
                  const meta = CM[status];
                  const checked = visibleStatuses.includes(status);

                  return (
                    <label
                      key={status}
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[var(--hover-2)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setVisibleStatuses((prev) =>
                            e.target.checked ? [...prev, status] : prev.filter((s) => s !== status),
                          );
                        }}
                        className="accent-[var(--accent)]"
                      />
                      <span className={`w-2 h-2 rounded-full ${meta?.dot ?? 'bg-gray-400'}`} />
                      <span className="text-sm text-[var(--text-primary)]/80">{ST_LABEL[status]}</span>
                      <span className="ml-auto min-w-6 rounded-md bg-[var(--hover-2)] px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums text-[var(--text-primary)]/75">
                        {loading ? '…' : (statusCounts.get(status) ?? 0)}
                      </span>
                    </label>
                  );
                })}
                {!loading && (
                  <div
                    aria-live="polite"
                    className="border-t border-[var(--border-color)] pt-2 text-xs text-[var(--text-primary)]/70"
                  >
                    Скрыто по статусу на доске и в списке · {hiddenCount}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
