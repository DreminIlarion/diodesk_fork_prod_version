import { FileText, Link2, Loader2, Plus, RefreshCcw, X } from 'lucide-react';
import { contractsApi } from '@/entities/api/client';
import { useContractsTabModel } from './model/useContractsTabModel';
import { ContractForm } from './ui/ContractForm';
import { ContractList } from './ui/ContractList';
export { ContractSelect } from './ui/ContractSelect';

// ─── ContractsTab ─────────────────────────────────────────────────────────────
export function ContractsTab(props: Parameters<typeof useContractsTabModel>[0]) {
  const model = useContractsTabModel(props);
  const {
    totalItems, load, loading, projectId, setShowLinkModal, saving, showForm, resetForm,
    startCreate, fmtDate, showLinkModal, loadingLink, linkOptions
  } = model;

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]">
      {/* Заголовок вкладки */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
            <FileText size={21} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Договоры
              </h2>
              <span className="rounded-full border border-[var(--border-color)] bg-[var(--hover-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-primary)]/55">
                {totalItems}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[var(--text-primary)]/45">
              Сроки, условия и ставки по договорам
            </p>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            title="Обновить список"
            aria-label="Обновить список договоров"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]/50 transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCcw size={16} className={loading ? 'animate-spin' : ''} />
          </button>

          {projectId && (
            <button
              type="button"
              onClick={() => setShowLinkModal(true)}
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)]/75 hover:bg-[var(--hover-2)]"
            >
              <Link2 size={16} /> Привязать существующий
            </button>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => (showForm ? resetForm() : startCreate())}
            className={`flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              showForm
                ? 'border border-[var(--border-color)] bg-[var(--hover-2)] text-[var(--text-primary)]/75 hover:bg-[var(--hover-3)]'
                : 'bg-[var(--accent)] text-white shadow-sm hover:brightness-110'
            }`}
          >
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? 'Закрыть форму' : 'Добавить договор'}
          </button>
        </div>
      </div>

      {/* Создание / редактирование */}
      {showForm && (
        <ContractForm model={model} />
      )}

      {/* Список договоров */}
      <ContractList model={model} />

      {/* Модалка «Привязать существующий» — только для проекта */}
      {showLinkModal && projectId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setShowLinkModal(false)}
          />
          <div className="relative w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
            <h3 className="mb-4 text-lg font-bold text-[var(--text-primary)]">
              Привязать договор
            </h3>

            {loadingLink ? (
              <div className="flex justify-center py-10">
                <Loader2 className="animate-spin text-[var(--accent)]" />
              </div>
            ) : (
              <div className="max-h-[60vh] space-y-2 overflow-y-auto">
                {linkOptions.filter(c => !(c.project_ids ?? []).includes(projectId)).length === 0 ? (
                  <p className="py-6 text-center text-sm text-[var(--text-primary)]/40">
                    Нет доступных договоров
                  </p>
                ) : (
                  linkOptions
                    .filter(c => !(c.project_ids ?? []).includes(projectId))
                    .map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={async () => {
                          await contractsApi.linkProject(c.id, projectId);
                          setShowLinkModal(false);
                          await load();
                        }}
                        className="w-full rounded-xl border border-[var(--border-color)] px-4 py-3 text-left hover:bg-[var(--hover-2)]"
                      >
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {c.name}
                        </p>
                        <p className="text-xs text-[var(--text-primary)]/45">
                          {fmtDate(c.date_start)}
                        </p>
                      </button>
                    ))
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowLinkModal(false)}
              className="mt-4 w-full rounded-xl bg-[var(--hover-2)] py-2.5 text-sm font-medium text-[var(--text-primary)]/70"
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
