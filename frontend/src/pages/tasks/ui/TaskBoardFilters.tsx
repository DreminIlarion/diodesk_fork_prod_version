import { FolderOpen, Ticket, User, UserCheck, List, LayoutGrid, BarChart3, ArrowRight,
  Milestone } from 'lucide-react';
import type { useTasksModel } from '../model/useTasksModel';
import { AsyncDD } from './AsyncDD';
import { SelectDD } from './SelectDD';
import { STAGE_STATUS_LABEL } from '../model/config';

export function TaskBoardFilters({ model }: { model: ReturnType<typeof useTasksModel> }) {
  const {
    ctxTabs, setMode, mode, selP, setFilter, ldProjAsync, selStage, projectStages,
    loadingStages, navigate, selT, setSelTLabel, ticketLabelsRef, ldTicketsAsync,
    ticketNumbersRef, selA, ldAssAsync, umap, setProfileUser, setViewMode, viewMode
  } = model;

  return (
    <div className="flex-shrink-0 flex items-center justify-between gap-3 flex-wrap mb-4">
      <div className="flex min-w-0 max-w-full items-center gap-2.5 flex-wrap">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--hover-2)] p-1">
          {ctxTabs.map((t) => {
            const I = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setMode(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === t.id
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]/80 hover:bg-[var(--hover-2)]'
                  }`}
              >
                <I className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

                  {mode === 'project' && (
          <div className="flex max-w-full items-center gap-2 flex-wrap">
            <div className="w-72 min-w-0 max-w-full">
<AsyncDD
  value={selP}
  onChange={(v) => setFilter({ project_id: v || null, stage_id: null })}
  loadFn={ldProjAsync}
  placeholder="Выберите проект"
  icon={FolderOpen}
/>
            </div>

            {selP && (
              <div className="w-64 min-w-0 max-w-full">


                <SelectDD
  value={selStage}
  onChange={(v) => setFilter({ stage_id: v || null })}
  options={projectStages.map((s: any) => ({
    value: s.id,
    label: `${s.execution_order}. ${s.name}`,
    sublabel: STAGE_STATUS_LABEL[s.status] ?? s.status,
  }))}
  placeholder={
                    loadingStages
                      ? 'Загрузка...'
                      : projectStages.length === 0
                        ? 'В проекте нет этапов'
                        : 'Все этапы'
                  }
  icon={Milestone}
  searchable
  disabled={loadingStages || projectStages.length === 0}
/>
                
              </div>
            )}

            {selP && (
              <button
                type="button"
                onClick={() => navigate(`/projects/${selP}`, { state: { fromTaskBoard: true } })}
                title="Перейти к проекту"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center
                           rounded-xl border border-[var(--border-color)]
                           bg-[var(--hover-2)] text-[var(--text-primary)]/60
                           transition-colors hover:bg-[var(--hover-3)] hover:text-[var(--accent)]"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        {mode === 'ticket' && (
          <div className="flex max-w-full items-center gap-2">
            <div className="w-80 min-w-0 max-w-full">
            <AsyncDD
  value={selT}
  onChange={(v) => {
    setFilter({ ticket_id: v || null });
    setSelTLabel(v ? ticketLabelsRef.current[v] ?? '' : '');
  }}
  loadFn={ldTicketsAsync}
  placeholder="Выберите заявку"
  icon={Ticket}
  wide
/>
            </div>

            {selT && ticketNumbersRef.current[selT] && (
              <button
                type="button"
                onClick={() => navigate(`/tickets/${ticketNumbersRef.current[selT]}`)}
                title="Перейти к заявке"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center
             rounded-xl border border-[var(--border-color)]
             bg-[var(--hover-2)] text-[var(--text-primary)]/60
             transition-colors hover:bg-[var(--hover-3)] hover:text-[var(--accent)]"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        {mode === 'assignee' && (
          <div className="flex max-w-full items-center gap-2">
            <div className="w-72 min-w-0 max-w-full">
<AsyncDD
  value={selA}
  onChange={(v) => setFilter({ assignee_id: v || null })}
  loadFn={ldAssAsync}
  placeholder="Выберите исполнителя"
  icon={UserCheck}
/>
            </div>

            {selA && (() => {
              const u = umap.get(selA);
              if (!u) return null;
              return (
                <button
                  type="button"
                  onClick={() => setProfileUser(u)}
                  title="Показать профиль"
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center
                   rounded-xl border border-[var(--border-color)]
                   bg-[var(--hover-2)] text-[var(--text-primary)]/60
                   transition-colors hover:bg-[var(--hover-3)] hover:text-[var(--accent)]"
                >
                  <User className="w-4 h-4" />
                </button>
              );
            })()}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--hover-2)] p-1">
        <button
          onClick={() => setViewMode('kanban')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${viewMode === 'kanban'
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
            : 'text-[var(--text-secondary)] hover:bg-[var(--hover-2)]'
            }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Доска
        </button>

        <button
          onClick={() => setViewMode('list')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${viewMode === 'list'
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
            : 'text-[var(--text-secondary)] hover:bg-[var(--hover-2)]'
            }`}
        >
          <List className="w-3.5 h-3.5" />
          Список
        </button>

        <button
          type="button"
          onClick={() => setViewMode('analytics')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${viewMode === 'analytics'
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
            : 'text-[var(--text-secondary)] hover:bg-[var(--hover-2)]'
            }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Аналитика
        </button>
      </div>
    </div>
  );
}
