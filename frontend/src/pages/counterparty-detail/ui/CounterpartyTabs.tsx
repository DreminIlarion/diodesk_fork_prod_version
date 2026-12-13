import { Link } from 'react-router-dom';
import { Users, FileText, Clock, Plus, CheckCircle2, UserPlus, Ticket, History, ChevronRight, FolderOpen } from 'lucide-react';
import { CounterpartyOverview } from './CounterpartyOverview';
import type { useCounterpartyDetailModel } from '../model/useCounterpartyDetailModel';
import { ContactsTab } from './ContactsTab';
import { ProductsTab } from './ProductsTab';
import { ContractsTab } from './ContractsTab';
import { BranchesTab } from './BranchesTab';
import { Avatar } from './Avatar';
import { PROJECT_STATUS_LABELS, TICKET_STATUS_LABELS, TICKET_PRIORITY_LABELS } from '../model/config';

export function CounterpartyTabs({ model }: { model: ReturnType<typeof useCounterpartyDetailModel> & { counterparty: NonNullable<ReturnType<typeof useCounterpartyDetailModel>['counterparty']> } }) {
  const {
    activeTab, counterparty, fmtDate, id, customers, loadData, setProductsCount,
    setContractsCount, projectsCount, projects, canAddBranch, navigate, tickets,
    statusClr, priorityClr, fmtDateShort
  } = model;

  return (
    <div className="cp-body">
      {activeTab === 'info' && <CounterpartyOverview model={model} />}
      {/* Контактные лица */}

      {activeTab === 'contact' && (
  <ContactsTab
    counterpartyId={id!}
    persons={counterparty.contact_persons || []}
    customers={customers}
    onRefresh={loadData}
  />
)}

      {/* Продукты */}

      {activeTab === 'products' && (
  <ProductsTab
    counterpartyId={id!}
    onCountChange={setProductsCount}
  />
)}

{activeTab === 'contracts' && (
  <ContractsTab
    counterpartyId={id!}
    onCountChange={setContractsCount}
  />
)}

      {/* Проекты */}

      {activeTab === 'projects' && (
        <div className="cp-list bg-[var(--hover-1)] rounded-[20px] border border-[var(--border-color)] overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2.5">
              <FolderOpen
                size={18}
                className="text-[var(--text-primary)]/40"
              />

              Проекты

              {projectsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[var(--hover-3)] text-sm text-[var(--text-primary)]/50">
                  {projectsCount}
                </span>
              )}
            </h2>

            <Link
              to={`/projects/new?counterparty_id=${id}`}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent)] text-white text-base font-medium shadow-md hover:bg-[var(--accent-light)] transition-colors"
            >
              <Plus size={16} />
              Создать
            </Link>
          </div>

          <div className="p-6">
            {projects.length === 0 ? (
              <div className="text-center py-16">
                <FolderOpen
                  size={40}
                  className="text-[var(--text-primary)]/15 mx-auto mb-4"
                />

                <p className="text-[var(--text-primary)]/60 text-base font-semibold mb-1">
                  Нет проектов
                </p>

                <p className="text-[var(--text-primary)]/40 text-sm mb-5">
                  У контрагента пока нет
                  связанных проектов
                </p>

                <Link
                  to={`/projects/new?counterparty_id=${id}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white text-base font-medium transition-colors"
                >
                  <Plus size={16} />
                  Создать проект
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {projects.map(project => (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    className="flex items-start justify-between gap-4 py-4 px-2 hover:bg-[var(--hover-1)] rounded-xl transition-colors group"
                  >
                    <div className="flex gap-4 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center text-[var(--accent)] flex-shrink-0">
                        <FolderOpen
                          size={20}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          {project.key && (
                            <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-sm">
                              {project.key}
                            </span>
                          )}

                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-sm font-medium border ${project.status ===
                              'active'
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : 'bg-neutral-500/15 text-[var(--text-muted)] border-[var(--text-muted)]/15'
                              }`}
                          >
                            {PROJECT_STATUS_LABELS[project.status] ?? project.status}
                          </span>
                        </div>

                        <p className="text-base font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                          {project.name}
                        </p>

                        {project.description && (
                          <p className="text-sm text-[var(--text-primary)]/40 mt-1 line-clamp-2">
                            {
                              project.description
                            }
                          </p>
                        )}
                      </div>
                    </div>

                    <ChevronRight className="w-5 h-5 text-[var(--text-primary)]/20 group-hover:text-[var(--accent)] flex-shrink-0 mt-3 transition-colors" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Подразделения */}

      {activeTab === 'branches' &&
        canAddBranch && (
          <BranchesTab
            counterpartyId={id!}
            counterpartyName={
              counterparty.name
            }
          />
        )}

      {/* Сотрудники */}

      {activeTab === 'customers' && (
        <div className="cp-list bg-[var(--hover-1)] rounded-[20px] border border-[var(--border-color)] overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2.5">
              <Users
                size={18}
                className="text-[var(--text-primary)]/40"
              />
              Сотрудники

              {customers.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[var(--hover-3)] text-sm text-[var(--text-primary)]/50">
                  {customers.length}
                </span>
              )}
            </h2>

            <button
              onClick={() =>
                navigate('/invitations')
              }
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent)] text-white text-base font-medium shadow-md hover:bg-[var(--accent-light)] transition-all"
            >
              <UserPlus size={16} />
              Пригласить
            </button>
          </div>

          <div className="p-6">
            {customers.length === 0 ? (
              <div className="text-center py-16">
                <Users
                  size={36}
                  className="text-[var(--text-primary)]/15 mx-auto mb-4"
                />

                <p className="text-[var(--text-primary)]/50 text-base">
                  Нет сотрудников
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {customers.map(c => (
                  <div
                    key={c.id}
                    className="flex items-center gap-4 py-4 px-2"
                  >
                    {c.avatar_url ? (
                      <img
                        src={c.avatar_url}
                        alt=""
                        className="w-10 h-10 rounded-full object-cover border border-[var(--border-color)]"
                      />
                    ) : (
                      <Avatar
                        name={
                          c.full_name ||
                          c.username
                        }
                      />
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="text-base font-semibold text-[var(--text-primary)] truncate">
                        {c.full_name ||
                          c.username ||
                          'Без имени'}
                      </p>

                      <p className="text-sm text-[var(--text-primary)]/40 truncate">
                        {c.email}
                      </p>
                    </div>

                    <span
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border flex-shrink-0 ${c.is_active
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
                        : 'bg-[var(--hover-2)] text-[var(--text-primary)]/40 border-[var(--border-color)]'
                        }`}
                    >
                      {c.is_active
                        ? 'Активен'
                        : 'Неактивен'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Заявки */}

      {activeTab === 'tickets' && (
        <div className="cp-list bg-[var(--hover-1)] rounded-[20px] border border-[var(--border-color)] overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2.5">
              <Ticket
                size={18}
                className="text-[var(--text-primary)]/40"
              />
              Заявки
            </h2>

            <Link
              state={{ ticketOrigin: true }} to={`/tickets/new?counterparty_id=${id}`}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent)] text-white text-base font-medium shadow-md"
            >
              <Plus size={16} />
              Создать
            </Link>
          </div>

          <div className="p-6">
            {tickets.length === 0 ? (
              <div className="text-center py-16">
                <FileText
                  size={36}
                  className="text-[var(--text-primary)]/15 mx-auto mb-4"
                />

                <p className="text-[var(--text-primary)]/50 text-base">
                  Нет заявок
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {tickets.map(ticket => (
                  <Link
                    key={ticket.id}
                    to={`/tickets/${ticket.number}`}
                    className="flex items-start justify-between gap-4 py-4 px-2 hover:bg-[var(--hover-1)] rounded-xl transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="text-[var(--accent)] font-mono text-sm bg-[var(--accent-soft)] border border-[var(--accent)]/15 px-2 py-0.5 rounded-lg">
                          #{ticket.number}
                        </span>

                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-sm font-medium border ${statusClr(
                            ticket.status,
                          )}`}
                        >
                          {TICKET_STATUS_LABELS[
                            ticket.status
                          ] || ticket.status}
                        </span>

                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-sm font-medium border ${priorityClr(
                            ticket.priority,
                          )}`}
                        >
                          {TICKET_PRIORITY_LABELS[
                            ticket.priority
                          ] ||
                            ticket.priority}
                        </span>
                      </div>

                      <p className="text-base font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                        {ticket.title}
                      </p>

                      <p className="text-sm text-[var(--text-primary)]/40 mt-1">
                        {fmtDateShort(
                          ticket.created_at,
                        )}
                      </p>
                    </div>

                    <ChevronRight className="w-4 h-4 text-[var(--text-primary)]/20 group-hover:text-[var(--accent)] flex-shrink-0 mt-1" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* История */}

      {activeTab === 'history' && (
        <div className="cp-list bg-[var(--hover-1)] rounded-[20px] border border-[var(--border-color)] overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2.5">
              <History
                size={18}
                className="text-[var(--text-primary)]/40"
              />
              История
            </h2>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
                <CheckCircle2
                  size={20}
                  className="text-emerald-400"
                />
              </div>

              <div>
                <p className="text-[var(--text-primary)] font-semibold text-base">
                  Контрагент создан
                </p>

                <p className="text-[var(--text-primary)]/50 text-sm mt-1">
                  {fmtDate(
                    counterparty.created_at,
                  )}
                </p>
              </div>
            </div>

            {counterparty.updated_at !==
              counterparty.created_at && (
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-500/15 flex items-center justify-center flex-shrink-0">
                    <Clock
                      size={20}
                      className="text-[var(--info)]"
                    />
                  </div>

                  <div>
                    <p className="text-[var(--text-primary)] font-semibold text-base">
                      Данные обновлены
                    </p>

                    <p className="text-[var(--text-primary)]/50 text-sm mt-1">
                      {fmtDate(
                        counterparty.updated_at,
                      )}
                    </p>
                  </div>
                </div>
              )}
          </div>
        </div>
      )}
    </div>
  );
}
