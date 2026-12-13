import { Building2, File, FolderOpen, User, Milestone } from 'lucide-react';
import { renderInlineFormatting } from '@/entities/ticket/ui/TicketDescriptionContent';
import type { useNewTicketModel } from '../model/useNewTicketModel';

export function ReviewStep({ model }: { model: ReturnType<typeof useNewTicketModel> }) {
  const {
    setStep, selectedProject, selectedStage, selectedCounterparty, cpName, isCustomer,
    customerCounterparty, actualReporter, uName, title, descriptionBlocks, currentType,
    currentPriority, tags, generalFiles, formatFileSize
  } = model;

  return (
    <div>
      <div className="mb-7">
        <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
          Проверка заявки
        </h2>

        <p className="mt-1 text-base text-[var(--text-primary)]/50">
          Проверьте данные перед отправкой
        </p>
      </div>

      {/* Main data */}

      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">
            Основное
          </h3>

          <button
            type="button"
            onClick={() => setStep(1)}
            className="text-sm font-medium text-[var(--accent)] hover:opacity-80"
          >
            Изменить
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--border-color)]">
          <div className="grid gap-6 border-b border-[var(--border-color)] p-5 md:grid-cols-2">
            {/* Binding */}

            <div>
              <p className="mb-2 text-sm text-[var(--text-primary)]/45">
                Привязка
              </p>

              {selectedProject ? (
                <div>
                  <div className="flex items-center gap-3">
                    <FolderOpen className="h-5 w-5 text-amber-400" />

                    <div>
                      <p className="text-base font-medium text-[var(--text-primary)]">
                        {selectedProject.name}
                      </p>

                      <p className="text-sm text-[var(--text-primary)]/45">
                        {selectedProject.key}
                      </p>
                    </div>
                  </div>

                  {selectedStage && (
                    <div className="mt-3 flex items-center gap-3 pl-8">
                      <Milestone className="h-4 w-4 text-amber-400" />

                      <p className="text-sm text-[var(--text-primary)]/70">
                        Этап: {selectedStage.execution_order}. {selectedStage.name}
                      </p>
                    </div>
                  )}
                </div>
              ) : selectedCounterparty ? (
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-blue-400" />

                  <span className="text-base font-medium text-[var(--text-primary)]">
                    {cpName(selectedCounterparty)}
                  </span>
                </div>
              ) : isCustomer && customerCounterparty ? (
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-blue-400" />

                  <span className="text-base font-medium text-[var(--text-primary)]">
                    {cpName(customerCounterparty)}
                  </span>
                </div>
              ) : (
                <p className="text-base text-[var(--text-primary)]/60">
                  Без привязки
                </p>
              )}
            </div>

            {/* Reporter */}

            <div>
              <p className="mb-2 text-sm text-[var(--text-primary)]/45">
                Инициатор
              </p>

              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-emerald-400" />

                <div>
                  <p className="text-base font-medium text-[var(--text-primary)]">
                    {actualReporter
                      ? uName(actualReporter)
                      : '—'}
                  </p>

                  {actualReporter?.email && (
                    <p className="text-sm text-[var(--text-primary)]/45">
                      {actualReporter.email}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Ticket content */}

          <div className="p-5">
            <p className="text-sm text-[var(--text-primary)]/45">
              Тема
            </p>

            <h4 className="mt-1 text-xl font-semibold text-[var(--text-primary)]">
              {title || '—'}
            </h4>

            <div className="my-5 border-t border-[var(--border-color)]" />

            <p className="mb-3 text-sm text-[var(--text-primary)]/45">
              Описание
            </p>

            <div className="space-y-4">
              {descriptionBlocks.map((block) => {
                if (block.type === 'text') {
                  if (!block.value.trim()) return null;

                  return (
                    <div
                      key={block.id}
                      className="
                        whitespace-pre-wrap break-words
                        text-base leading-7
                        text-[var(--text-primary)]/90
                      "
                    >
                      {renderInlineFormatting(block.value)}
                    </div>
                  );
                }

                if (
                  block.type === 'image' &&
                  block.localPreview
                ) {
                  return (
                    <img
                      key={block.id}
                      src={block.localPreview}
                      alt="Вложение"
                      className="
                        max-h-[420px] max-w-full
                        rounded-xl border border-[var(--border-color)]
                        object-contain
                      "
                    />
                  );
                }

                return null;
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Classification */}

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">
            Классификация
          </h3>

          <button
            type="button"
            onClick={() => setStep(2)}
            className="text-sm font-medium text-[var(--accent)] hover:opacity-80"
          >
            Изменить
          </button>
        </div>

        <div className="rounded-xl border border-[var(--border-color)] p-5">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm text-[var(--text-primary)]/45">
                Тип
              </p>

              {currentType && (
                <div className="flex items-center gap-3">
                  <currentType.icon
                    className={`h-6 w-6 ${currentType.color}`}
                  />

                  <span className="text-base font-semibold text-[var(--text-primary)]">
                    {currentType.label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-sm text-[var(--text-primary)]/45">
                Приоритет
              </p>

              {currentPriority && (
                <div className="flex items-center gap-3">
                  <currentPriority.icon
                    className={`h-7 w-7 ${currentPriority.iconColor}`}
                  />

                  <span className="text-base font-semibold text-[var(--text-primary)]">
                    {currentPriority.label}
                  </span>
                </div>
              )}
            </div>
          </div>

          {tags.length > 0 && (
            <>
              <div className="my-5 border-t border-[var(--border-color)]" />

              <p className="mb-3 text-sm text-[var(--text-primary)]/45">
                Теги
              </p>

              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag.name}
                    className="rounded-lg px-3 py-1.5 text-sm font-medium"
                    style={{
                      backgroundColor: `${tag.color || '#94a3b8'
                        }20`,
                      color: tag.color || '#cbd5e1',
                    }}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Files */}

      {generalFiles.length > 0 && (
        <section className="mt-8">
          <h3 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">
            Файлы
            <span className="ml-2 font-normal text-[var(--text-primary)]/45">
              {generalFiles.length}
            </span>
          </h3>

          <div className="space-y-2 rounded-xl border border-[var(--border-color)] p-4">
            {generalFiles.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 py-1"
              >
                <File className="h-5 w-5 shrink-0 text-[var(--text-primary)]/40" />

                <span className="min-w-0 flex-1 truncate text-base text-[var(--text-primary)]">
                  {item.file.name}
                </span>

                <span className="shrink-0 text-sm text-[var(--text-primary)]/40">
                  {formatFileSize(item.file.size)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
