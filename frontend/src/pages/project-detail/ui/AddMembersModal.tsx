import { Loader2, UserPlus, Search, X, Check } from 'lucide-react';
import type { useProjectDetailModel } from '../model/useProjectDetailModel';
import { PROJECT_ROLES } from '../model/config';
import { getUserName } from '../lib/helpers';
import { Avatar } from './Avatar';

export function AddMembersModal({ model }: { model: ReturnType<typeof useProjectDetailModel> }) {
  const {
    addingMembers, setShowAddModal, setSelectedRoles, selectedRoles, selectedUsers,
    searchUser, setSearchUser, loadingAvailable, filteredAvailable, toggleUser,
    handleAddMembers
  } = model;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !addingMembers && setShowAddModal(false)}
      />

      <div
        className="relative flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Добавить участников
            </h2>

            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Выберите сотрудников и роли в проекте
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(false)}
            disabled={addingMembers}
            className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--hover-2)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          {/* ROLES */}
          <div>
            <label className="mb-3 block text-sm font-medium text-[var(--text-secondary)]">
              Роли в проекте
            </label>

            <div className="flex flex-wrap gap-2">
              {PROJECT_ROLES.map(role => (
                <button
                  key={role.value}
                  type="button"
                  onClick={() =>
                    setSelectedRoles(previous =>
                      previous.includes(role.value)
                        ? previous.filter(value => value !== role.value)
                        : [...previous, role.value],
                    )
                  }
                  className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                    selectedRoles.includes(role.value)
                      ? `${role.bg} ${role.color} ${role.border}`
                      : 'border-[var(--border-color)] bg-[var(--hover-2)] text-[var(--text-secondary)]'
                  }`}
                >
                  {role.label}
                </button>
              ))}
            </div>
          </div>

          {/* USERS */}
          <div>
            <label className="mb-3 block text-sm font-medium text-[var(--text-secondary)]">
              Сотрудники
              {selectedUsers.size > 0 && (
                <span className="ml-2 text-[var(--accent)]">
                  {selectedUsers.size} выбрано
                </span>
              )}
            </label>

            <div className="relative mb-3">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />

              <input
                value={searchUser}
                onChange={event => setSearchUser(event.target.value)}
                placeholder="Поиск сотрудников..."
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] py-3 pl-11 pr-4 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border border-[var(--border-color)]">
              {loadingAvailable ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
                </div>
              ) : filteredAvailable.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                  Сотрудники не найдены
                </div>
              ) : (
                filteredAvailable.map(item => {
                  const selected = selectedUsers.has(item.id);
                  const name = getUserName(item);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleUser(item)}
                      className={`flex w-full items-center gap-3 border-b border-[var(--border-color)] px-4 py-3 text-left transition-colors last:border-0 ${
                        selected
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--hover-2)]'
                      }`}
                    >
                      <Avatar name={name} size="sm" />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {name}
                        </p>

                        {item.email && (
                          <p className="mt-1 truncate text-xs text-[var(--text-muted)]">
                            {item.email}
                          </p>
                        )}
                      </div>

                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent)]'
                            : 'border-[var(--border-color)]'
                        }`}
                      >
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-white" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-color)] px-6 py-4">
          <button
            type="button"
            onClick={() => setShowAddModal(false)}
            disabled={addingMembers}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] px-5 py-3 text-sm font-medium text-[var(--text-secondary)]"
          >
            Отмена
          </button>

          <button
            type="button"
            onClick={handleAddMembers}
            disabled={
              !selectedUsers.size ||
              !selectedRoles.length ||
              addingMembers
            }
            className="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {addingMembers ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Добавить {selectedUsers.size > 0 ? `(${selectedUsers.size})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}
