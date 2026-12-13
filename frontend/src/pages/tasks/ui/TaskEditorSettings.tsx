import { ArrowRight, FolderOpen, Milestone, Ticket, UserCheck } from 'lucide-react';
import type { useTaskEditorModel } from '../model/useTaskEditorModel';
import { INP, STAGE_STATUS_LABEL, PRI_LIST, PM, SP_SERIES, ST_LABEL } from '../model/config';
import { AsyncDD } from './AsyncDD';
import { SelectDD } from './SelectDD';

export function TaskEditorSettings({ model }: { model: ReturnType<typeof useTaskEditorModel> }) {
  const {
    mode, projectId, setProjectId, loadProjects, navigate, stageId, setStageId,
    projectStages, loadingStages, lockTicket, ticketId, setTicketId, loadTickets,
    baseTicket, requesterLabel, ticketStageName, ticketStageOrder, ticketLabel, setPri,
    pri, setSp, sp, estimatedHours, setEstimatedHours, dueDate, setDueDate, assigneeId,
    setAssigneeId, loadUsers, setTodo, todo
  } = model;

  return (
    <aside className="min-w-0 space-y-5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
      <h2 className="text-base font-bold">Детали</h2>
      {/* Исполнитель */}
      <div>
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Исполнитель</label>
        <AsyncDD value={assigneeId} onChange={setAssigneeId} loadFn={loadUsers} placeholder="Не назначен" icon={UserCheck} />
      </div>

      {mode === 'create' && !!assigneeId && (
        <label className="flex items-start gap-2 text-sm font-medium">
          <input type="checkbox" className="mt-1 accent-[var(--accent)]" checked={todo} onChange={event => setTodo(event.target.checked)} />
          Сразу перевести в «{ST_LABEL.todo}»
        </label>
      )}

      <div className="space-y-4 border-t border-[var(--border-color)] pt-4">
        {/* Проект */}
        <div>
          <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
            Проект
          </label>
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <AsyncDD
                value={projectId}
                onChange={setProjectId}
                loadFn={loadProjects}
                placeholder="Не выбран"
                icon={FolderOpen}
              />
            </div>

            {projectId && (
              <button
                type="button"
                onClick={() => navigate(`/projects/${projectId}`)}
                title="Перейти к проекту"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center
             rounded-lg border border-[var(--border-color)]
             bg-[var(--hover-1)] text-[var(--text-primary)]/60
             transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--accent)]"
              >
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </div>


        {projectId && (
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Этап проекта
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <SelectDD
                  value={stageId}
                  onChange={setStageId}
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
                        : 'Не выбран'
                  }
                  icon={Milestone}
                  searchable
                  disabled={loadingStages || projectStages.length === 0}
                />
              </div>

              {stageId && (
                <button
                  type="button"
                  onClick={() => navigate(`/projects/${projectId}/stages`)}
                  title="Перейти к этапам проекта"
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center
                             rounded-lg border border-[var(--border-color)]
                             bg-[var(--hover-1)] text-[var(--text-primary)]/60
                             transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--accent)]"
                >
                  <ArrowRight size={18} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Заявка */}
        {!lockTicket && (
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Заявка
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <AsyncDD
                  value={ticketId}
                  onChange={setTicketId}
                  loadFn={loadTickets}
                  placeholder="Выберите заявку"
                  icon={Ticket}
                  wide
                />
              </div>

              {ticketId && (
                <button
                  type="button"
                  onClick={() => navigate(`/tickets/${ticketId}`)}
                  title="Перейти к заявке"
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center
               rounded-lg border border-[var(--border-color)]
               bg-[var(--hover-1)] text-[var(--text-primary)]/60
               transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--accent)]"
                >
                  <ArrowRight size={18} />
                </button>
              )}
            </div>
          </div>
        )}

        {lockTicket && (
          <div className="flex items-start gap-3 rounded-lg border border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-3.5">
            <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-[var(--text-secondary)]" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Создание на основании заявки
              </p>

              {baseTicket ? (
                <>
                  <p className="mt-1.5 break-words text-sm font-medium text-[var(--text-primary)]/85">
                    <span className="text-[var(--text-secondary)]">
                      {baseTicket.number}
                    </span>
                    {' — '}
                    {baseTicket.title}
                  </p>

                  {!!requesterLabel && (
                    <p className="mt-1 text-sm text-[var(--text-primary)]/55">
                      от: {requesterLabel}
                    </p>
                  )}

                  {ticketStageName && (
                    <div className="mt-2.5 inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--hover-2)] px-2.5 py-1.5">
                      <Milestone className="h-4 w-4 shrink-0 text-[var(--text-primary)]/55" />

                      <span className="break-words text-sm font-medium text-[var(--text-primary)]/75">
                        Этап {ticketStageOrder != null
                          ? String(ticketStageOrder).padStart(2, '0')
                          : '—'} · {ticketStageName}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <p className="mt-1 text-sm text-[var(--text-primary)]/60">
                  {ticketLabel || 'Заявка будет привязана автоматически'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Приоритет */}
        <div>
          <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Приоритет</label>
          <div className="grid grid-cols-2 gap-2">
            {PRI_LIST.map((p) => {
              const m = PM[p.value];
              return (
                <button type="button" aria-pressed={pri === p.value} key={p.value} onClick={() => setPri(p.value)}
                  className={`flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium border transition-all ${pri === p.value ? `${m.bg} text-[var(--text-primary)] ${m.brd} font-bold` : 'bg-[var(--hover-1)] text-[var(--text-secondary)] border-[var(--border-color)] hover:bg-[var(--hover-2)]'
                    }`}>
                  <span className={`w-2 h-2 rounded-full ${m.dot}`} />{p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Сложность */}
        <div>
          <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
            Сложность
          </label>
          <div className="flex flex-wrap gap-2">
            {SP_SERIES.map((v) => (
              <button
                key={v} aria-pressed={sp === String(v)}
                onClick={() => setSp(String(v))}
                className={`px-3 py-2 rounded-lg text-sm border transition-all ${sp === String(v)
                  ? 'bg-[var(--hover-3)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold'
                  : 'bg-[var(--hover-1)] text-[var(--text-secondary)] border-[var(--border-color)] hover:bg-[var(--hover-2)]'
                  }`}
              >
                {v}
              </button>
            ))}
            <button
              onClick={() => setSp('')}
              className={`px-3 py-2 rounded-lg text-sm border transition-all ${sp === ''
                ? 'bg-[var(--hover-3)] text-[var(--text-primary)] border-[var(--border-strong)] font-bold'
                : 'bg-[var(--hover-1)] text-[var(--text-secondary)] border-[var(--border-color)] hover:bg-[var(--hover-2)]'
                }`}
            >
              Без сложности
            </button>
          </div>
        </div>

        {/* Трудозатраты и срок */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5" title="Плановые трудозатраты">План, ч</label>
            <input type="number" min="0" step="0.5" value={estimatedHours} onChange={(e) => setEstimatedHours(e.target.value)} placeholder="Например 4" className={INP + " min-w-0"} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Срок</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={INP + " min-w-0"} />
          </div>
        </div>
      </div>
    </aside>
  );
}
