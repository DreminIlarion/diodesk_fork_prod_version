import { TicketInsights } from '@/entities/ticket/ui/TicketInsights';
import { ProjectReport } from '@/widgets/project-report/ProjectReport';
import { useState } from 'react';
import { ActionButton, ActionLink } from '@/shared/ui/ActionButton';
import { ProjectOverview } from './ProjectOverview';
import { Link } from 'react-router-dom';
import { Users, Loader2, Plus, Ticket, UserPlus, ChevronRight } from 'lucide-react';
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
  const [confirmId, setConfirmId] = useState('');
  const [removing, setRemoving] = useState(false);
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
      {activeTab === 'analytics' && (
        <div className="space-y-5">
          <ProjectReport projectId={project.id} stages={model.stages} />
          {projectTickets.length > 0 && (
            <TicketInsights tickets={projectTickets} title="Заявки по статусам" />
          )}
        </div>
      )}
      {activeTab === 'info' && <ProjectOverview model={model} />}
      {activeTab === 'contracts' && !project.counterparty_id && (
        <div className="pd-panel">Для договора укажите контрагента проекта.</div>
      )}

      {/* MEMBERS */}
      {activeTab === 'members' && (
        <div className="desk-surface overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-color)] px-5 py-4">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">Участники проекта</h2>

              <p className="mt-1 text-sm text-[var(--text-muted)]">Всего — {members.length}</p>
            </div>

            {project.status !== 'archived' && !loadingMembers && !model.memberError && model.assignableRoles.length > 0 && (
              <ActionButton
                type="button"
                onClick={() => setShowAddModal(true)}
              >
                <UserPlus className="h-4 w-4" />
                Добавить
              </ActionButton>
            )}
          </div>

          <div className="p-5">
            {loadingMembers ? (
              <div className="flex justify-center py-14">
                <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
              </div>
            ) : model.memberError ? (
              <div role="alert">Участники не загрузились. <button className="underline" onClick={loadMembers}>Повторить</button></div>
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
                      <Avatar src={display.avatarUrl} name={display.name} />

                      <div className="min-w-0 flex-1 basis-44">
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
                        {member.roles.map(value => getRoleMeta(value).label).join(', ')}
                      </span>

                      {model.manageMembers && member.user_id !== project.owner_id && !member.roles.includes('owner') && (
                        confirmId !== member.user_id ? (
                          <button type="button" disabled={removing} aria-label={'Удалить из проекта — ' + display.name}
                            className="text-sm text-[var(--text-secondary)] hover:underline"
                            onClick={() => setConfirmId(member.user_id)}>Удалить</button>
                        ) : <div className="flex w-full flex-wrap items-center gap-3 rounded-xl bg-[var(--hover-2)] p-3">
                          <span className="flex-1 text-sm">{display.isMe ? 'Выйти из проекта?' : 'Удалить участника из проекта?'}</span>
                          <button disabled={removing} onClick={() => setConfirmId('')}>Отмена</button>
                          <ActionButton disabled={removing} onClick={async () => {
                            setRemoving(true);
                            try {
                              await projectsApi.removeMember(project.id, member.user_id);
                              setConfirmId('');
                              toast({title:'Участник удалён из проекта'});
                              await loadMembers();
                            } catch {
                              toast({title:'Не удалось удалить участника', variant:'destructive'});
                            } finally {setRemoving(false);}
                          }}>{removing ? 'Удаляем…' : 'Подтвердить'}</ActionButton>
                        </div>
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
              <ActionLink
                state={{ ticketOrigin: true }} to={`/tickets/new?project_id=${project.id}`}
              >
                <Plus className="h-4 w-4" />
                Создать
              </ActionLink>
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
