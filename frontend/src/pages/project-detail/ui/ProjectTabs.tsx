import { ProjectOverview } from './ProjectOverview';
import { Link } from 'react-router-dom';
import { Users, Loader2, Plus, Ticket, UserPlus, ChevronRight, X } from 'lucide-react';
import { projectsApi } from '@/entities/api/client';
import { ContractsTab } from '@/widgets/contracts/ContractsTab';
import type { useProjectDetailModel } from '../model/useProjectDetailModel';
import { Avatar } from './Avatar';
import { getRoleMeta, fmtDate } from '../lib/helpers';
import { TICKET_STATUS_LABELS, TICKET_PRIORITY_LABELS } from '../model/config';

export function ProjectTabs({
  model,
}: {
  model: ReturnType<typeof useProjectDetailModel> & {
    project: NonNullable<ReturnType<typeof useProjectDetailModel>['project']>;
  };
}) {
  const {
    activeTab,
    project,
    members,
    projectTickets,
    canEdit,
    setShowAddModal,
    loadingMembers,
    resolveDisplay,
    toast,
    loadMembers,
    loadingTickets,
    statusClass,
    priorityClass,
    setContractsCount,
  } = model;

  return (
    <div className="min-w-0">
      {activeTab === 'info' && <ProjectOverview model={model} />}
      {activeTab === 'contracts' && !project.counterparty_id && (
        <div className="pd-panel">Для договора укажите контрагента проекта.</div>
      )}

      {/* MEMBERS */}
      {activeTab === 'members' && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)]">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] px-6 py-5">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">Участники проекта</h2>

              <p className="mt-1 text-sm text-[var(--text-muted)]">{members.length} участников</p>
            </div>

            {canEdit && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white"
              >
                <UserPlus className="h-4 w-4" />
                Добавить
              </button>
            )}
          </div>

          <div className="p-5">
            {loadingMembers ? (
              <div className="flex justify-center py-14">
                <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
              </div>
            ) : members.length === 0 ? (
              <div className="py-14 text-center">
                <Users className="mx-auto h-10 w-10 text-[var(--text-disabled)]" />
                <p className="mt-3 text-sm text-[var(--text-muted)]">Участники не найдены</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {members.map((member) => {
                  const display = resolveDisplay(member);
                  const role = getRoleMeta(member.project_role);

                  return (
                    <div key={member.user_id} className="flex flex-wrap items-center gap-3 px-2 py-4">
                      <Avatar name={display.name} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {display.name}
                          </p>

                          {display.isMe && (
                            <span className="rounded-md bg-[var(--hover-2)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
                              Вы
                            </span>
                          )}
                        </div>

                        {display.email && (
                          <p className="mt-1 truncate text-xs text-[var(--text-muted)]">{display.email}</p>
                        )}
                      </div>

                      <span
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${role.bg} ${role.color} ${role.border}`}
                      >
                        {role.label}
                      </span>

                      {canEdit && member.project_role !== 'owner' && (
                        <button
                          type="button"
                          title="Удалить участника"
                          onClick={async () => {
                            if (!window.confirm(`Удалить «${display.name}» из проекта?`)) {
                              return;
                            }

                            try {
                              await projectsApi.removeMember(project.id, member.user_id);

                              toast({ title: 'Участник удалён' });
                              await loadMembers();
                            } catch {
                              toast({
                                title: 'Ошибка',
                                description: 'Не удалось удалить участника',
                                variant: 'destructive',
                              });
                            }
                          }}
                          className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TICKETS */}
      {activeTab === 'tickets' && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)]">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] px-6 py-5">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">Заявки проекта</h2>

              <p className="mt-1 text-sm text-[var(--text-muted)]">{projectTickets.length} заявок</p>
            </div>

            {canEdit && (
              <Link
                state={{ ticketOrigin: true }} to={`/tickets/new?project_id=${project.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                Создать
              </Link>
            )}
          </div>

          <div className="p-5">
            {loadingTickets ? (
              <div className="flex justify-center py-14">
                <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
              </div>
            ) : projectTickets.length === 0 ? (
              <div className="py-14 text-center">
                <Ticket className="mx-auto h-10 w-10 text-[var(--text-disabled)]" />
                <p className="mt-3 text-sm text-[var(--text-muted)]">Заявок пока нет</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {projectTickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    to={`/tickets/${ticket.number}`}
                    className="group flex items-center gap-4 px-2 py-4 transition-colors hover:bg-[var(--hover-2)]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                        {ticket.title}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-[var(--text-muted)]">#{ticket.number}</span>

                        <span
                          className={`rounded-md border px-2 py-1 text-xs font-medium ${statusClass(ticket.status)}`}
                        >
                          {TICKET_STATUS_LABELS[ticket.status] ?? ticket.status}
                        </span>

                        <span
                          className={`rounded-md border px-2 py-1 text-xs font-medium ${priorityClass(ticket.priority)}`}
                        >
                          {TICKET_PRIORITY_LABELS[ticket.priority] ?? ticket.priority}
                        </span>
                      </div>
                    </div>

                    <span className="hidden shrink-0 text-xs text-[var(--text-muted)] sm:block">
                      {fmtDate(ticket.created_at)}
                    </span>

                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-disabled)] group-hover:text-[var(--accent)]" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTRACTS */}
      {activeTab === 'contracts' && project.counterparty_id && (
        <ContractsTab
          counterpartyId={project.counterparty_id}
          projectId={project.id}
          onCountChange={setContractsCount}
        />
      )}
    </div>
  );
}
