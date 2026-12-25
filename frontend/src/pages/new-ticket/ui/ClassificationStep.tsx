import { CheckCircle2, Loader2, Plus, X } from 'lucide-react';
import type { TicketPriority, TicketType } from '@/entities/types';
import type { useNewTicketModel } from '../model/useNewTicketModel';
import { TICKET_TYPES, PRIORITIES, PRESET_TAGS } from '../model/config';

export function ClassificationStep({ model }: { model: ReturnType<typeof useNewTicketModel> }) {
  const {
    aiLoading, aiTimedOut, aiSuggestion, type, setType, priority, setPriority, tags,
    removeTag, cleanAiTags, toggleTag, setShowCustomTagInput, showCustomTagInput,
    newTagInput, setNewTagInput, addCustomTag
  } = model;

  const suggestion = aiSuggestion?.source !== 'rules'
    ? PRIORITIES.find(item => item.value === aiSuggestion?.suggested_priority)
    : undefined;

  return (
    <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
        {/* Tags */}

        <section>
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">
              Теги
            </h3>

            <p className="mt-1 text-base text-[var(--text-primary)]/50">
              Выберите, чего касается заявка
            </p>
          </div>

          {/* Selected tags */}

          {tags.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-medium text-[var(--text-primary)]/55">
                Выбрано
              </p>

              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button
                    key={tag.name}
                    type="button"
                    onClick={() => removeTag(tag.name)}
                    className="
                      inline-flex items-center gap-2
                      rounded-lg border
                      px-3.5 py-2 text-base font-medium
                      transition hover:brightness-110
                    "
                    style={{
                      backgroundColor: `${tag.color || '#94a3b8'
                        }18`,
                      borderColor: `${tag.color || '#94a3b8'
                        }55`,
                      color: tag.color || '#cbd5e1',
                    }}
                  >
                    {tag.name}

                    <X className="h-4 w-4 opacity-70" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* AI tags */}

          {cleanAiTags.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-medium text-amber-400">
                Предложено по описанию
              </p>

              <div className="flex flex-wrap gap-2">
                {cleanAiTags.map((tag) => (
                  <button
                    key={tag.name}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className="
                      inline-flex items-center gap-2
                      rounded-lg
                      border border-amber-500/30
                      bg-amber-500/[0.06]
                      px-3.5 py-2 text-base
                      text-amber-300
                      transition
                      hover:bg-amber-500/10
                    "
                  >
                    <Plus className="h-4 w-4" />
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Presets */}

          <div className="mt-5">
            <p className="mb-2 text-sm font-medium text-[var(--text-primary)]/55">
              Доступные теги
            </p>

            <div className="flex flex-wrap gap-2">
              {PRESET_TAGS.filter(
                (tag) =>
                  !tags.some(
                    (current) =>
                      current.name.toLowerCase() ===
                      tag.name.toLowerCase(),
                  ),
              ).map((tag) => (
                <button
                  key={tag.name}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className="
                    inline-flex items-center gap-2
                    rounded-lg
                    border border-[var(--border-color)]
                    bg-[var(--hover-1)]
                    px-3.5 py-2 text-base
                    text-[var(--text-primary)]/70
                    transition
                    hover:bg-[var(--hover-2)]
                    hover:text-[var(--text-primary)]
                  "
                >
                  <Plus className="h-4 w-4 text-[var(--text-primary)]/35" />
                  {tag.name}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowCustomTagInput(true)}
                className="
                  inline-flex items-center gap-2
                  rounded-lg border border-dashed
                  border-[var(--text-primary)]/20
                  px-3.5 py-2 text-base
                  text-[var(--text-primary)]/55
                  transition
                  hover:border-[var(--text-primary)]/35
                  hover:text-[var(--text-primary)]
                "
              >
                <Plus className="h-4 w-4" />
                Свой тег
              </button>
            </div>
          </div>

          {showCustomTagInput && (
            <div className="mt-4 flex max-w-xl gap-2">
              <input
                autoFocus
                value={newTagInput}
                onChange={(event) =>
                  setNewTagInput(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    addCustomTag();
                  }

                  if (event.key === 'Escape') {
                    setNewTagInput('');
                    setShowCustomTagInput(false);
                  }
                }}
                placeholder="Название тега"
                className="input-field min-w-0 flex-1 py-3 text-base"
              />

              <button
                type="button"
                disabled={!newTagInput.trim()}
                onClick={addCustomTag}
                className="
                  rounded-xl bg-[var(--accent)]
                  px-5 py-3 text-base font-medium text-white
                  disabled:opacity-40
                "
              >
                Добавить
              </button>

              <button
                type="button"
                onClick={() => {
                  setNewTagInput('');
                  setShowCustomTagInput(false);
                }}
                className="rounded-xl px-3 text-[var(--text-primary)]/45 hover:bg-[var(--hover-1)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          )}
        </section>
        <div role="status" className="mt-3 text-sm text-[var(--text-secondary)]">
          {aiLoading && !aiTimedOut && <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin"/>Ищем подсказки…</span>}
          {aiTimedOut && !aiSuggestion && 'Подсказки недоступны. Выберите параметры вручную.'}
        </div>
      </div>
      <div>
        {/* Type */}

        <section>
          <label className="block text-lg font-semibold text-[var(--text-primary)]">
            Тип заявки
          </label>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TICKET_TYPES.map((item) => {
              const selected = type === item.value;
              const Icon = item.icon;

              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setType(item.value as TicketType)
                  }
                  className={`
                    flex min-h-[76px] items-center gap-3
                    rounded-xl border px-4 py-3
                    text-left transition
                    ${selected
                      ? item.badge
                      : 'border-[var(--border-color)] bg-[var(--hover-1)]/40 hover:bg-[var(--hover-1)]'
                    }
                  `}
                >
                  <Icon
                    className={`h-6 w-6 shrink-0 ${item.color}`}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold text-[var(--text-primary)]">
                      {item.label}
                    </p>

                    <p className="text-sm text-[var(--text-primary)]/45">
                      {item.desc}
                    </p>
                  </div>

                  {selected && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Priority */}

        <section className="mt-8 border-t border-[var(--border-color)] pt-7">
          <label className="block text-lg font-semibold text-[var(--text-primary)]">
            Приоритет
          </label>

          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {PRIORITIES.map((item) => {
              const selected = priority === item.value;
              const Icon = item.icon;

              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setPriority(item.value as TicketPriority)
                  }
                  className={`
                    relative flex min-h-[96px]
                    items-center gap-3
                    rounded-xl border px-4 py-4
                    text-left transition
                    ${selected
                      ? item.selected
                      : 'border-[var(--border-color)] bg-[var(--hover-1)]/40 hover:bg-[var(--hover-1)]'
                    }
                  `}
                >
                  <Icon
                    className={`h-8 w-8 shrink-0 ${item.iconColor}`}
                  />

                  <div className="min-w-0">
                    <p className="text-base font-semibold text-[var(--text-primary)]">
                      {item.label}
                    </p>

                    <p className="text-sm text-[var(--text-primary)]/45">
                      {item.desc}
                    </p>
                  </div>

                  {selected && (
                    <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-[var(--text-primary)]/60" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {suggestion && suggestion.value !== priority && (
          <button type="button" className="mt-3 text-sm text-[var(--accent)] hover:underline"
            onClick={() => setPriority(suggestion.value as TicketPriority)}>
            Применить подсказку · {suggestion.label} приоритет
          </button>
        )}
      </div>
    </div>
  );
}
