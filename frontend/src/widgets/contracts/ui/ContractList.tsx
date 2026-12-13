import { AlertTriangle, Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock,
  Edit, FileText, Hash, Loader2, Plus, RefreshCcw, Trash2 } from 'lucide-react';
import type { useContractsTabModel } from '../model/useContractsTabModel';

export function ContractList({ model }: { model: ReturnType<typeof useContractsTabModel> }) {
  const {
    totalItems, totalPages, page, loading, error, load, contracts, showForm,
    startCreate, expandedId, confirmDeleteId, formatMoney, setExpandedId, fmtDate,
    projectId, deleteError, setConfirmDeleteId, setDeleteError, deletingId,
    handleDelete, startEdit, setPage
  } = model;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-color)] px-4 py-4 sm:px-6">
        <div>
          <h3 className="font-semibold text-[var(--text-primary)]">
            Список договоров
          </h3>
          <p className="mt-0.5 text-sm text-[var(--text-primary)]/40">
            Всего: {totalItems}
          </p>
        </div>

        {totalPages > 1 && (
          <span className="text-xs text-[var(--text-primary)]/40">
            Страница {page} из {totalPages}
          </span>
        )}
      </div>

      <div className="space-y-3 p-3 sm:p-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <Loader2 size={24} className="animate-spin text-[var(--accent)]" />
            <p className="text-sm text-[var(--text-primary)]/40">
              Загружаем договоры…
            </p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-[var(--accent)]/15 bg-[var(--accent)]/5 px-5 py-12 text-center"
          >
            <AlertTriangle size={28} className="mb-3 text-[var(--accent)]" />
            <p className="font-medium text-[var(--text-primary)]">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-primary)]/70 transition-colors hover:bg-[var(--hover-2)]"
            >
              <RefreshCcw size={14} />
              Попробовать снова
            </button>
          </div>
        ) : contracts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-color)] px-5 py-14 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--hover-1)] text-[var(--text-primary)]/35">
              <FileText size={25} />
            </div>
            <p className="font-semibold text-[var(--text-primary)]">
              Договоров пока нет
            </p>
            <p className="mt-1 max-w-sm text-sm text-[var(--text-primary)]/40">
              Добавьте договор, чтобы сохранить сроки, сумму и условия обслуживания.
            </p>
            {!showForm && (
              <button
                type="button"
                onClick={startCreate}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:brightness-110"
              >
                <Plus size={16} />
                Добавить договор
              </button>
            )}
          </div>
        ) : (
          contracts.map(contract => {
            const isExpanded = expandedId === contract.id;
            const isConfirming = confirmDeleteId === contract.id;
            const contractRates = Array.isArray(contract.rates) ? contract.rates : [];
            const amount = formatMoney(contract.sum);

            return (
              <article
                key={contract.id}
                className={`overflow-hidden rounded-2xl border bg-[var(--bg-card)] transition-colors ${
                  isExpanded
                    ? 'border-[var(--accent)]/25'
                    : 'border-[var(--border-color)] hover:border-[var(--border-color)]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedId(isExpanded ? null : contract.id)}
                  className="flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-[var(--hover-1)] sm:items-center sm:gap-4 sm:px-5"
                >
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                    <FileText size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="min-w-0 whitespace-normal break-words font-semibold text-[var(--text-primary)]"
                        style={{ overflowWrap: 'anywhere' }}
                      >
                        {contract.name}
                      </span>

                      <span className="rounded-lg border border-[var(--border-color)] bg-[var(--hover-1)] px-2 py-0.5 text-xs font-medium text-[var(--text-primary)]/60">
                        {contract.type}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--hover-1)] px-2.5 py-1 text-xs text-[var(--text-primary)]/65">
                        <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--accent)]" />
                        <span
                          className="whitespace-normal break-words"
                          style={{ overflowWrap: 'anywhere' }}
                        >
                          {contract.status || 'Без статуса'}
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-primary)]/45">
                        <Calendar size={13} className="flex-shrink-0" />
                        {contract.date_end
                          ? `${fmtDate(contract.date_start)} — ${fmtDate(contract.date_end)}`
                          : `С ${fmtDate(contract.date_start)}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-shrink-0 flex-col items-end gap-2 pt-0.5">
                    {amount && (
                      <span className="max-w-[115px] break-words text-right text-xs font-semibold text-[var(--text-primary)]/70 sm:max-w-none sm:text-sm">
                        {amount}
                      </span>
                    )}

                    {isExpanded ? (
                      <ChevronUp size={17} className="text-[var(--text-primary)]/40" />
                    ) : (
                      <ChevronDown size={17} className="text-[var(--text-primary)]/35" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-[var(--border-color)] px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                      <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] p-3.5">
                        <Calendar
                          size={17}
                          className="mt-0.5 flex-shrink-0 text-[var(--text-primary)]/40"
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)]/40">
                            Срок действия
                          </p>
                          <p className="mt-1 break-words text-sm font-medium text-[var(--text-primary)]/80">
                            {fmtDate(contract.date_start)}
                            {' — '}
                            {fmtDate(contract.date_end)}
                          </p>
                        </div>
                      </div>

                      <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] p-3.5">
                        <Clock
                          size={17}
                          className="mt-0.5 flex-shrink-0 text-[var(--text-primary)]/40"
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)]/40">
                            Период оплаты
                          </p>
                          <p className="mt-1 break-words text-sm font-medium text-[var(--text-primary)]/80">
                            {contract.period || 'Не указан'}
                          </p>
                        </div>
                      </div>

                      <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] p-3.5">
                        <Hash
                          size={17}
                          className="mt-0.5 flex-shrink-0 text-[var(--text-primary)]/40"
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)]/40">
                            Сумма договора
                          </p>
                          <p className="mt-1 break-words text-sm font-medium text-[var(--text-primary)]/80">
                            {amount || 'Не указана'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                            Ставки
                          </h4>
                          <p className="mt-0.5 text-xs text-[var(--text-primary)]/40">
                            {contractRates.length
                              ? `Указано ставок: ${contractRates.length}`
                              : 'Ставки не добавлены'}
                          </p>
                        </div>
                      </div>

                      {contractRates.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-[var(--border-color)]">
                          {contractRates.map((rate, index) => {
                            const numericRate = Number(rate.rate);
                            const rateText = Number.isFinite(numericRate)
                              ? numericRate.toLocaleString('ru-RU')
                              : String(rate.rate ?? '—');

                            const hours = [
                              rate.hours_subscription != null
                                ? `Абонентские: ${rate.hours_subscription} ч`
                                : null,
                              rate.hours_its != null
                                ? `ИТС: ${rate.hours_its} ч`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ');

                            return (
                              <div
                                key={rate.id ?? `${rate.type_rate}-${index}`}
                                className={`grid grid-cols-1 gap-3 bg-[var(--hover-1)] p-4 sm:grid-cols-3 ${
                                  index > 0
                                    ? 'border-t border-[var(--border-color)]'
                                    : ''
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)]/40">
                                    Вид ставки
                                  </p>
                                  <p className="mt-1 break-words text-sm font-medium text-[var(--text-primary)]/80">
                                    {rate.type_rate || `Ставка ${index + 1}`}
                                  </p>
                                </div>

                                <div className="min-w-0">
                                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)]/40">
                                    Размер
                                  </p>
                                  <p className="mt-1 break-words text-sm text-[var(--text-primary)]/75">
                                    {rateText}
                                    {rate.unit_measurement_rate
                                      ? ` за ${rate.unit_measurement_rate}`
                                      : ''}
                                  </p>
                                </div>

                                <div className="min-w-0">
                                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)]/40">
                                    Часы
                                  </p>
                                  <p className="mt-1 break-words text-sm text-[var(--text-primary)]/75">
                                    {hours || 'Не указаны'}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 border-t border-[var(--border-color)] pt-4">
                      {isConfirming ? (
                        <div className="rounded-xl border border-[var(--accent)]/20 bg-[var(--accent)]/5 p-4">
                          <div className="flex items-start gap-3">
                            <AlertTriangle
                              size={18}
                              className="mt-0.5 flex-shrink-0 text-[var(--accent)]"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[var(--text-primary)]">
                                {projectId
                                  ? 'Отвязать этот договор от проекта?'
                                  : 'Удалить этот договор?'}
                              </p>
                              <p
                                className="mt-1 break-words text-sm text-[var(--text-primary)]/55"
                                style={{ overflowWrap: 'anywhere' }}
                              >
                                {contract.name}.
                                {projectId
                                  ? ' Договор останется у контрагента, но пропадёт из проекта.'
                                  : ' Это действие нельзя отменить.'}
                              </p>
                            </div>
                          </div>

                          {deleteError && (
                            <p
                              role="alert"
                              className="mt-3 text-sm text-[var(--accent)]"
                            >
                              {deleteError}
                            </p>
                          )}

                          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setDeleteError(null);
                              }}
                              disabled={deletingId === contract.id}
                              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]/70 transition-colors hover:bg-[var(--hover-2)] disabled:opacity-50"
                            >
                              {projectId ? 'Оставить' : 'Оставить договор'}
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDelete(contract.id)}
                              disabled={deletingId === contract.id}
                              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId === contract.id ? (
                                <Loader2 size={15} className="animate-spin" />
                              ) : (
                                <Trash2 size={15} />
                              )}
                              {projectId ? 'Отвязать' : 'Удалить договор'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-xs text-[var(--text-primary)]/40">
                            {projectId
                              ? 'Можно изменить условия или отвязать договор от проекта.'
                              : 'Можно изменить условия или удалить договор.'}
                          </p>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(contract)}
                              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--hover-1)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)]/75 transition-colors hover:bg-[var(--hover-2)]"
                            >
                              <Edit size={15} />
                              Изменить
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setConfirmDeleteId(contract.id);
                              }}
                              className="inline-flex items-center gap-2 rounded-lg border border-[var(--accent)]/20 bg-[var(--accent)]/5 px-3.5 py-2 text-sm font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/10"
                            >
                              <Trash2 size={15} />
                              {projectId ? 'Отвязать' : 'Удалить'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {!loading && !error && contracts.length > 0 && totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-color)] px-4 py-4 sm:px-6">
          <span className="text-sm text-[var(--text-primary)]/45">
            Страница {page} из {totalPages}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage(currentPage => Math.max(1, currentPage - 1))}
              disabled={page <= 1}
              aria-label="Предыдущая страница"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]/65 transition-colors hover:bg-[var(--hover-2)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              type="button"
              onClick={() =>
                setPage(currentPage => Math.min(totalPages, currentPage + 1))
              }
              disabled={page >= totalPages}
              aria-label="Следующая страница"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]/65 transition-colors hover:bg-[var(--hover-2)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
