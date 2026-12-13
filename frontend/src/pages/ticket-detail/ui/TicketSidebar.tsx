import { Link } from 'react-router-dom';
import { User, FileText, Loader2, UserPlus, UserCheck, Building2, Phone, Mail, ChevronRight,
  FolderOpen, Archive, Milestone } from 'lucide-react';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import { STATUS_LABELS, PRIORITY_LABELS } from '../model/config';

export function TicketSidebar({ model }: { model: ReturnType<typeof useTicketDetailModel> & { ticket: NonNullable<ReturnType<typeof useTicketDetailModel>['ticket']> } }) {
  const {
    ticket, getAssigneeName, canAssign, loadSupportUsers, setShowAssigneeModal,
    getTypeColor, getStatusColor, getPriorityColor, formatDate, loadingProject, project,
    ticketStage, STAGE_STATUS_DOT, STAGE_STATUS_LABELS, counterparty, actorNames, user
  } = model;

  return (
    <aside
      className="
      space-y-6 animate-in fade-in duration-500
      lg:sticky lg:top-6 lg:self-start
      lg:max-h-[calc(100vh-24px)]
      overflow-y-auto overscroll-contain
      pr-1
      scrollbar-thin scrollbar-thumb-[var(--hover-3)] scrollbar-track-transparent
    "
    >
      <div className="bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-6">
        <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-3">
          <UserCheck className="w-5 h-5 text-[var(--info)]" /> Исполнитель
        </h3>
        {ticket.assignee_id ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-700 to-red-800 flex items-center justify-center shadow-sm">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)] text-base">
                  {getAssigneeName() || 'Исполнитель'}
                </p>
                <p className="text-sm text-[var(--text-primary)]/40">
                  Текущий исполнитель
                </p>
              </div>
            </div>
            {canAssign && (
              <button
                onClick={() => {
                  loadSupportUsers();
                  setShowAssigneeModal(true);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/70 hover:text-[var(--text-primary)] border border-[var(--border-color)] transition-all"
              >
                Изменить
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[var(--hover-2)] border border-dashed border-[var(--border-color)] flex items-center justify-center">
                <User className="w-6 h-6 text-[var(--text-primary)]/40" />
              </div>
              <p className="text-[var(--text-primary)]/40 text-base">
                Не назначен
              </p>
            </div>
            {canAssign && (
              <button
                onClick={() => {
                  loadSupportUsers();
                  setShowAssigneeModal(true);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[var(--accent)]/40 hover:bg-[var(--accent)]/60 text-[var(--text-primary)]/80 hover:text-[var(--text-primary)] border border-[var(--accent)]/20 transition-all"
              >
                <UserPlus className="w-4 h-4" /> Назначить
              </button>
            )}
          </div>
        )}
      </div>

      <div className="bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-6">
        <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-3">
          <FileText className="w-5 h-5 text-[var(--text-primary)]/60" /> Информация
        </h3>
       <div className="space-y-4">
  {[
    {
      label: 'Номер',
      value: (
    <span className="font-mono">
      {ticket.number || '—'}
    </span>
      ),
    },
    {
      label: 'Тип',
      value: (
    <span
      className={`px-3 py-1 rounded-lg text-base font-medium border ${getTypeColor(
        ticket.type,
      )}`}
    >
      {ticket.type}
    </span>
      ),
    },
    ...(ticket.work_type?.trim()
      ? [
      {
        label: 'Вид работ',
        value: (
          <span className="max-w-[60%] break-words text-right text-base text-[var(--text-primary)]">
            {ticket.work_type.trim()}
          </span>
        ),
      },
    ]
      : []),
    {
      label: 'Статус',
      value: (
    <span
      className={`px-3 py-1 rounded-lg text-base font-medium border ${getStatusColor(
        ticket.status || '',
      )}`}
    >
      {STATUS_LABELS[ticket.status || ''] || ticket.status}
    </span>
      ),
    },
    {
      label: 'Приоритет',
      value: (
    <span
      className={`px-3 py-1 rounded-lg text-base font-medium border ${getPriorityColor(
        ticket.priority,
      )}`}
    >
      {PRIORITY_LABELS[ticket.priority] || ticket.priority}
    </span>
      ),
    },
  ].map((r) => (
    <div
      key={r.label}
      className="flex justify-between items-center py-2 border-b border-[var(--border-color)]"
    >
      <span className="text-[var(--text-primary)]/50 text-base">
    {r.label}
      </span>
      {r.value}
    </div>
  ))}

  {ticket.is_archived && (
    <div className="flex justify-between items-center py-2 border-b border-[var(--border-color)]">
      <span className="text-[var(--text-primary)]/50 text-base">
    Архив
      </span>
      <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-base font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
    <Archive className="w-3.5 h-3.5" /> Да
      </span>
    </div>
  )}

  <div className="pt-3 space-y-3">
    {[
      { label: 'Создана', value: formatDate(ticket.created_at) },
      ...(ticket.closed_at
    ? [{ label: 'Закрыта', value: formatDate(ticket.closed_at) }]
    : []),
      { label: 'Обновлена', value: formatDate(ticket.updated_at) },
    ].map((r) => (
      <div key={r.label}>
    <span className="text-[var(--text-primary)]/50 text-base block mb-1">
      {r.label}
    </span>
    <span className="text-[var(--text-primary)] text-base">
      {r.value}
    </span>
      </div>
    ))}
  </div>
</div>
      </div>

      {/* Проект */}
      {(loadingProject || project) && (
        <section className="bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h3 className="text-xl font-semibold text-[var(--text-primary)] flex items-center gap-3">
              <FolderOpen className="w-5 h-5 text-amber-400" />
              Проект
            </h3>

            {project && (
              <Link
                to={`/projects/${project.id}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline shrink-0"
              >
                Открыть
                <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {loadingProject ? (
            <div className="flex items-center gap-3 py-2 text-sm text-[var(--text-primary)]/40">
              <Loader2 className="w-4 h-4 animate-spin" />
              Загружаем проект…
            </div>
                        ) : project ? (
            <>
              <Link
                to={`/projects/${project.id}`}
                className="group block rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 hover:bg-[var(--hover-2)] hover:border-[var(--border-hover)] transition-colors"
              >
                <div className="flex items-start gap-3">

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                      {project.name || 'Без названия'}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {project.key && (
                        <span className="font-mono text-sm text-[var(--text-primary)]/40">
                          {project.key}
                        </span>
                      )}

                      <span
                        className={[
                          'rounded-md border px-2 py-0.5 text-[15px] font-medium',
                          project.status === 'active'
                            ? 'status-resolved'
                            : 'status-closed',
                        ].join(' ')}
                      >
                        {project.status === 'active' ? 'Активен' : 'Архив'}
                      </span>
                    </div>

                    {project.description && (
                      <p className="mt-3 line-clamp-2 text-sm leading-5 text-[var(--text-primary)]/45">
                        {project.description}
                      </p>
                    )}
                  </div>

                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-primary)]/25 group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>

              {/* ── ЭТАП ── */}
              {ticketStage && (
                <Link
                  to={`/projects/${project.id}/stages`}
                  className="group mt-3 block rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 hover:bg-[var(--hover-2)] hover:border-[var(--border-hover)] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                      <Milestone className="w-4 h-4 text-amber-400" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`w-2 h-2 rounded-full ${STAGE_STATUS_DOT[ticketStage.status] || 'bg-slate-400'}`}
                        />
                        <span className="text-xs text-[var(--text-primary)]/45">
                          Этап {String(ticketStage.execution_order).padStart(2, '0')}
                        </span>
                      </div>

                      <p className="truncate text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                        {ticketStage.name}
                      </p>

                      <p className="mt-1 text-xs text-[var(--text-primary)]/45">
                        {STAGE_STATUS_LABELS[ticketStage.status] || ticketStage.status}
                        {ticketStage.planned_end &&
                          ` · до ${new Date(ticketStage.planned_end).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}`}
                      </p>
                    </div>

                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-primary)]/25 group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              )}
            </>
          ) : null}
        </section>
      )}

      <div className="bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-6">
        <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-3">
          <Building2 className="w-5 h-5 text-[var(--text-primary)]/60" /> Контрагент
        </h3>
        {counterparty ? (
          <div className="space-y-3">
            <p className="text-[var(--text-primary)] font-semibold text-lg">
              {counterparty.name}
            </p>
            <p className="text-[var(--text-primary)]/50 text-base">
              {counterparty.legal_name}
            </p>
            {counterparty.inn && (
              <p className="text-[var(--text-primary)]/40 text-base">
                ИНН: {counterparty.inn}
              </p>
            )}
            {counterparty.phone && (
              <a
                href={`tel:${counterparty.phone}`}
                className="flex items-center gap-2 text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60 text-base"
              >
                <Phone className="w-4 h-4" />
                {counterparty.phone}
              </a>
            )}
            {counterparty.email && (
              <a
                href={`mailto:${counterparty.email}`}
                className="flex items-center gap-2 text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60 text-base break-all"
              >
                <Mail className="w-4 h-4" />
                {counterparty.email}
              </a>
            )}
          </div>
        ) : (
          <p className="text-[var(--text-primary)]/50 text-base">Не указан</p>
        )}
      </div>

      <div className="bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-6">
        <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-3">
          <User className="w-5 h-5 text-[var(--text-primary)]/60" /> Автор
        </h3>
        {(() => {
          const reporter = ticket.reporter;
          const createdById = ticket.created_by;
          const reporterId = ticket.reporter_id;

          if (reporter?.full_name || reporter?.username || reporter?.email) {
            const name = reporter.full_name || reporter.username || 'Пользователь';
            const email = reporter.email;

            const roleLabels: Record<string, string> = {
              customer: 'Клиент',
              customer_admin: 'Администратор клиента',
              support_agent: 'Агент',
              support_manager: 'Менеджер',
              admin: 'Администратор',
            };

            const userRoleLabel =
              reporter.roles && reporter.roles.length > 0
                ? reporter.roles.map((r) => roleLabels[r] || r).join(', ')
                : 'Пользователь';

            return (
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--accent)] flex items-center justify-center">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)] text-base">
                    {name}
                  </p>
                  {email && (
                    <p className="text-sm text-[var(--text-primary)]/40">
                      {email}
                    </p>
                  )}
                  {userRoleLabel && (
                    <p className="text-xs text-[var(--text-primary)]/25 mt-0.5">
                      {userRoleLabel}
                    </p>
                  )}
                </div>
              </div>
            );
          }

          const fallbackId = reporterId || createdById;
          const fallbackName = fallbackId ? actorNames.get(fallbackId) : null;

          if (fallbackName) {
            return (
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--accent)] flex items-center justify-center">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)] text-base">
                    {fallbackName}
                  </p>
                  <p className="text-xs text-[var(--text-primary)]/25 mt-0.5">
                    Автор заявки
                  </p>
                </div>
              </div>
            );
          }

          if (createdById === user?.id) {
            return (
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--accent)] flex items-center justify-center">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)] text-base">
                    {user?.full_name || user?.username || 'Вы'}
                  </p>
                  {user?.email && (
                    <p className="text-sm text-[var(--text-primary)]/40">
                      {user.email}
                    </p>
                  )}
                </div>
              </div>
            );
          }

          return (
            <p className="text-[var(--text-primary)]/40 text-base">
              Автор не указан
            </p>
          );
        })()}
      </div>
    </aside>
  );
}
