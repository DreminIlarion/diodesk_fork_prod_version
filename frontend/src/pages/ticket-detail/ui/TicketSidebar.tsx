import { WorkTime } from '@/entities/ticket/ui/WorkTime';
import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import { CopyValue } from '@/shared/ui/CopyValue';
import { ProfilePhoto } from '@/shared/ui/ProfilePhoto';
import { TicketRelations } from './TicketRelations';
import { User, FileText, UserPlus, UserCheck } from 'lucide-react';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';
import { ROLE_LABELS } from '../model/config';

export function TicketSidebar({ model }: { model: ReturnType<typeof useTicketDetailModel> & { ticket: NonNullable<ReturnType<typeof useTicketDetailModel>['ticket']> } }) {
  const {
    ticket, getAssigneeName, canAssign, loadSupportUsers, setShowAssigneeModal,
    formatDate, actorNames, user
  } = model;

  return (
    <aside className="td-sidebar">
      <WorkTime ticket={ticket} names={model.isStaff ? id=>{
        const agent=model.supportUsers.find(u=>u.id===id);
        return agent?.full_name||agent?.username||actorNames.get(id)||'Бывший исполнитель';
      }:undefined}/>
      {model.activeTab !== 'manage' && <div className="td-assignee-card bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-6">
        <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-3">
          <UserCheck className="w-5 h-5 text-[var(--info)]" /> Исполнитель
        </h3>
        {ticket.assignee_id ? (
          <div className="td-assignee">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-700 to-red-800 flex items-center justify-center shadow-sm">
                <ProfilePhoto src={model.getAvatar(ticket.assignee_id)}><User className="w-6 h-6 text-white" /></ProfilePhoto>
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)] text-base">
                  {getAssigneeName() || 'Исполнитель'}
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
          <div className="td-assignee">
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
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[var(--hover-1)] hover:bg-[var(--hover-2)] text-[var(--text-primary)] border border-[var(--border-color)] transition-all"
              >
                <UserPlus className="w-4 h-4" /> Назначить
              </button>
            )}
          </div>
        )}
      </div>}

      <TicketRelations model={model}/>
      <div className="td-info bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-6">
        <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-3">
          <FileText className="w-5 h-5 text-[var(--text-primary)]/60" /> Параметры заявки
        </h3>
       <div className="space-y-4">
  {[
    {
      label: 'Тип',
      value: (
        <TicketBadge kind="type" value={ticket.type}/>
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
      label: 'Приоритет',
      value: (
        <TicketBadge kind="priority" value={ticket.priority}/>
      ),
    },
  ].map((r) => (
    <div
      key={r.label}
      className="flex justify-between items-center gap-3 py-2 border-b border-[var(--border-color)]"
    >
      <span className="text-[var(--text-primary)]/50 text-base">
    {r.label}
      </span>
      {r.value}
    </div>
  ))}

          <div className="flex items-center justify-between gap-3 text-[var(--text-secondary)]">
            Обновлена <span>{formatDate(ticket.updated_at)}</span>
          </div>
        </div>
      </div>

      <div className="bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-6">
        <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-3">
          <User className="w-5 h-5 text-[var(--text-primary)]/60" /> Автор заявки
        </h3>
        {(() => {
          const reporter = ticket.reporter;
          const createdById = ticket.created_by;
          const reporterId = ticket.reporter_id;

          if (reporter?.full_name || reporter?.username || reporter?.email) {
            const name = reporter.full_name?.trim() || reporter.username || reporter.email;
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
                : null;

            return (
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--accent)] flex items-center justify-center">
                  <ProfilePhoto src={model.getAvatar(reporterId || createdById)}><User className="w-6 h-6 text-white" /></ProfilePhoto>
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)] text-base">
                    {name}
                  </p>
                  {email && email !== name && (
                    <p className="text-sm text-[var(--text-primary)]/40">
                      <CopyValue value={email}>{email}</CopyValue>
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
                  <ProfilePhoto src={model.getAvatar(fallbackId)}><User className="w-6 h-6 text-white" /></ProfilePhoto>
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)] text-base">
                    {fallbackName}
                  </p>
                </div>
              </div>
            );
          }

          if (createdById === user?.id) {
            return (
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--accent)] flex items-center justify-center">
                  <ProfilePhoto src={user?.avatar_url}><User className="w-6 h-6 text-white" /></ProfilePhoto>
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)] text-base">
                    {user?.full_name || user?.username || 'Вы'}
                  </p>
                  {user?.email && (
                    <p className="text-sm text-[var(--text-primary)]/40">
                      <CopyValue value={user.email}>{user.email}</CopyValue>
                    </p>
                  )}
                </div>
              </div>
            );
          }

          return (
            <p className="text-[var(--text-primary)]/40 text-base">
              {fallbackId ? (!reporterId || reporterId === createdById) && ROLE_LABELS[ticket.created_by_role]
                ? ROLE_LABELS[ticket.created_by_role] : 'Имя автора недоступно' : 'Автор не указан'}
            </p>
          );
        })()}
      </div>
    </aside>
  );
}
