import { CounterpartyWork } from './CounterpartyWork';
import { CopyField } from '@/shared/ui/CopyValue';
import { ActionButton } from '@/shared/ui/ActionButton';

import { Users, Clock, CheckCircle2, UserPlus, History } from 'lucide-react';
import { CounterpartyOverview } from './CounterpartyOverview';
import type { useCounterpartyDetailModel } from '../model/useCounterpartyDetailModel';
import { ContactsTab } from './ContactsTab';
import { ProductsTab } from './ProductsTab';
import { ContractsTab } from '@/widgets/contracts/ContractsTab';
import { BranchesTab } from './BranchesTab';
import { Avatar } from './Avatar';


export function CounterpartyTabs({ model }: { model: ReturnType<typeof useCounterpartyDetailModel> & { counterparty: NonNullable<ReturnType<typeof useCounterpartyDetailModel>['counterparty']> } }) {
  const {
    activeTab, counterparty, fmtDate, id, customers, loadData,
    setContractsCount, canAddBranch, navigate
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
  />
)}

{activeTab === 'contracts' && (
  <ContractsTab
    counterpartyId={id!}
    onCountChange={setContractsCount}
  />
)}

      {/* Проекты */}

      {activeTab === 'projects' && <CounterpartyWork model={model} mode="projects" />}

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

            <ActionButton
              onClick={() =>
                navigate('/invitations', {state:{counterpartyId:counterparty.id}})
              }
            >
              <UserPlus size={16} />
              Пригласить
            </ActionButton>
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
                        {c.email && <CopyField value={c.email}/>}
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

      {activeTab === 'tickets' && <CounterpartyWork model={model} mode="tickets" />}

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
