import { Trash2, GitBranch, ChevronDown } from 'lucide-react';
import type { useNewCounterpartyModel } from '../model/useNewCounterpartyModel';
import { labelCls } from '../model/config';
import { inputCls, emptyBranch } from '../lib/helpers';
import { BranchPhoneInput } from './BranchPhoneInput';
import { EmailInput } from './EmailInput';

export function BranchFields({ model }: { model: ReturnType<typeof useNewCounterpartyModel> }) {
  const {
    toggleBranches, branches, includeBranches, setBranches, updateBranch
  } = model;

  return (
    <>
      <button
        type="button"
        onClick={toggleBranches}
        className="w-full px-6 py-4 flex items-center gap-4 text-left hover:bg-[var(--hover-2)] transition-colors border-b border-[var(--border-color)]"
      >
        <GitBranch className="w-5 h-5 text-[var(--text-primary)]/35" />

        <div className="flex-1">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Подразделения
          </p>

          <p className="text-xs text-[var(--text-primary)]/35">
            Обособленные подразделения
          </p>
        </div>

        <span className="hidden sm:block text-xs text-[var(--text-primary)]/35">
          {branches.length
            ? `${branches.length} добавлено`
            : 'Не добавлены'}
        </span>

        <ChevronDown
          className={`w-4 h-4 text-[var(--text-primary)]/35 transition-transform ${includeBranches
              ? 'rotate-180'
              : ''
            }`}
        />
      </button>

      {includeBranches && (
        <div className="p-6 border-b border-[var(--border-color)] space-y-4">
          {branches.map(
            (branch, index) => (
              <div
                key={index}
                className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-4"
              >
                <div className="flex justify-between">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Подразделение{' '}
                    {index + 1}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      setBranches(
                        (prev) =>
                          prev.filter(
                            (_, i) =>
                              i !==
                              index,
                          ),
                      )
                    }
                    className="p-1.5 text-[var(--text-primary)]/30 hover:text-[var(--accent)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label
                      className={
                        labelCls
                      }
                    >
                      Название *
                    </label>

                    <input
                      value={
                        branch.name
                      }
                      onChange={(
                        event,
                      ) =>
                        updateBranch(
                          index,
                          {
                            ...branch,
                            name:
                              event
                                .target
                                .value,
                          },
                        )
                      }
                      className={inputCls()}
                    />
                  </div>

                  <div>
                    <label
                      className={
                        labelCls
                      }
                    >
                      Полное
                      наименование *
                    </label>

                    <input
                      value={
                        branch.legal_name
                      }
                      onChange={(
                        event,
                      ) =>
                        updateBranch(
                          index,
                          {
                            ...branch,
                            legal_name:
                              event
                                .target
                                .value,
                          },
                        )
                      }
                      className={inputCls()}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label
                      className={
                        labelCls
                      }
                    >
                      КПП *
                    </label>

                    <input
                      value={
                        branch.kpp
                      }
                      inputMode="numeric"
                      onChange={(
                        event,
                      ) =>
                        updateBranch(
                          index,
                          {
                            ...branch,
                            kpp:
                              event.target.value
                                .replace(
                                  /\D/g,
                                  '',
                                )
                                .slice(
                                  0,
                                  9,
                                ),
                          },
                        )
                      }
                      className={inputCls()}
                    />
                  </div>

                  <div>
                    <label
                      className={
                        labelCls
                      }
                    >
                      ОКПО
                    </label>

                    <input
                      value={
                        branch.okpo
                      }
                      inputMode="numeric"
                      onChange={(
                        event,
                      ) =>
                        updateBranch(
                          index,
                          {
                            ...branch,
                            okpo:
                              event.target.value
                                .replace(
                                  /\D/g,
                                  '',
                                )
                                .slice(
                                  0,
                                  10,
                                ),
                          },
                        )
                      }
                      className={inputCls()}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label
                      className={
                        labelCls
                      }
                    >
                      Телефон *
                    </label>

                    <BranchPhoneInput
                      value={
                        branch.phone
                      }
                      onChange={(
                        value,
                      ) =>
                        updateBranch(
                          index,
                          {
                            ...branch,
                            phone:
                              value,
                          },
                        )
                      }
                    />
                  </div>

                  <div>
                    <label
                      className={
                        labelCls
                      }
                    >
                      Email *
                    </label>

                    <EmailInput
                      value={
                        branch.email
                      }
                      onChange={(
                        value,
                      ) =>
                        updateBranch(
                          index,
                          {
                            ...branch,
                            email:
                              value,
                          },
                        )
                      }
                    />
                  </div>
                </div>

                <div>
                  <label
                    className={
                      labelCls
                    }
                  >
                    Адрес
                  </label>

                  <input
                    value={
                      branch.address
                    }
                    onChange={(
                      event,
                    ) =>
                      updateBranch(
                        index,
                        {
                          ...branch,
                          address:
                            event
                              .target
                              .value,
                        },
                      )
                    }
                    className={inputCls()}
                  />
                </div>
              </div>
            ),
          )}

          <button
            type="button"
            onClick={() =>
              setBranches(
                (prev) => [
                  ...prev,
                  emptyBranch(),
                ],
              )
            }
            className="w-full py-3 rounded-xl border border-dashed border-[var(--border-color)] text-sm text-[var(--text-primary)]/45 hover:text-[var(--text-primary)] hover:bg-[var(--hover-2)]"
          >
            + Добавить подразделение
          </button>
        </div>
      )}
    </>
  );
}
