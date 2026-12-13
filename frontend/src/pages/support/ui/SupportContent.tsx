import { FileText, AlertCircle, Paperclip, Send, Loader2, X, Building2, ChevronDown, Search } from 'lucide-react';
import type { useSupportModel } from '../model/useSupportModel';
import { CATEGORIES } from '../model/config';
import { getCounterpartyName, formatFileSize } from '../lib/helpers';

export function SupportContent({ model }: { model: ReturnType<typeof useSupportModel> }) {
  const {
    handleSubmit, category, setCategory, isCustomer, loadingCustomerCompany,
    customerCompany, canSelectCompany, companyDropdownRef, companySearch,
    setCompanySearch, setSelectedCompany, setShowCompanyDropdown, loadingCompanies,
    showCompanyDropdown, filteredCompanies, title, setTitle, description,
    setDescription, fileInputRef, addFiles, files, removeFile, error, submitting,
    selectedCounterpartyId
  } = model;

  return (
    <form
      onSubmit={handleSubmit}
      className="
        overflow-hidden rounded-2xl
        border border-[var(--border-color)]
        bg-[var(--bg-secondary)]
      "
    >

      {/* Form header */}

      <div className="border-b border-[var(--border-color)] px-6 py-5">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Создать обращение
        </h2>

        <p className="mt-1 text-sm text-[var(--text-primary)]/50">
          Расскажите, с чем вам нужна помощь
        </p>
      </div>

      <div className="space-y-7 p-6">

        {/* Category */}

        <section>
          <label className="mb-3 block text-sm font-semibold text-[var(--text-primary)]">
            Тип обращения
          </label>

          <div className="grid gap-3 sm:grid-cols-3">

            {CATEGORIES.map((item) => {
              const Icon = item.icon;
              const selected = category === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setCategory(item.value)}
                  className={`
                    rounded-xl border p-3 text-left
                    transition-colors
                    ${
                      selected
                        ? 'border-blue-500/40 bg-blue-500/10'
                        : 'border-[var(--border-color)] bg-[var(--hover-1)]/40 hover:bg-[var(--hover-1)]'
                    }
                  `}
                >
                  <Icon
                    className={`mb-2 h-5 w-5 ${
                      selected
                        ? 'text-blue-400'
                        : 'text-[var(--text-primary)]/50'
                    }`}
                  />

                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {item.label}
                  </p>

                  <p className="mt-1 text-xs text-[var(--text-primary)]/45">
                    {item.description}
                  </p>
                </button>
              );
            })}

          </div>
        </section>

        {/* Company */}

        <section>
          <label className="mb-2 block text-sm font-semibold text-[var(--text-primary)]">
            Компания
            <span className="ml-1 text-red-400">*</span>
          </label>

          {isCustomer ? (

            <div
              className="
                flex min-h-[52px] items-center gap-3
                rounded-xl border border-[var(--border-color)]
                bg-[var(--hover-1)]
                px-4
              "
            >
              <Building2 className="h-5 w-5 shrink-0 text-blue-400" />

              <span className="min-w-0 truncate text-base text-[var(--text-primary)]">
                {loadingCustomerCompany
                  ? 'Загружаем компанию...'
                  : customerCompany
                    ? getCounterpartyName(customerCompany)
                    : 'Ваша компания'}
              </span>
            </div>

          ) : canSelectCompany ? (

            <div ref={companyDropdownRef} className="relative">

              <div
                className="
                  flex h-[52px] items-center gap-3
                  rounded-xl border border-[var(--border-color)]
                  bg-[var(--hover-1)]
                  px-4
                  focus-within:border-[var(--accent)]
                "
              >
                <Search className="h-5 w-5 shrink-0 text-[var(--text-primary)]/45" />

                <input
                  type="text"
                  value={companySearch}
                  onChange={(event) => {
                    setCompanySearch(event.target.value);
                    setSelectedCompany(null);
                    setShowCompanyDropdown(true);
                  }}
                  onFocus={() => setShowCompanyDropdown(true)}
                  placeholder="Найти компанию по названию или ИНН"
                  className="
                    min-w-0 flex-1
                    border-0 bg-transparent
                    text-base text-[var(--text-primary)]
                    outline-none
                    placeholder:text-[var(--text-primary)]/35
                  "
                />

                {loadingCompanies ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[var(--text-primary)]/45" />
                ) : (
                  <ChevronDown className="h-5 w-5 shrink-0 text-[var(--text-primary)]/45" />
                )}
              </div>

              {showCompanyDropdown && (
                <div
                  className="
                    absolute left-0 right-0 top-full z-50 mt-2
                    max-h-72 overflow-y-auto
                    rounded-xl border border-[var(--border-color)]
                    bg-[var(--bg-primary)]
                    p-1.5 shadow-xl
                  "
                >

                  {loadingCompanies ? (
                    <div className="px-4 py-5 text-center text-sm text-[var(--text-primary)]/50">
                      Загружаем компании...
                    </div>
                  ) : filteredCompanies.length === 0 ? (
                    <div className="px-4 py-5 text-center text-sm text-[var(--text-primary)]/50">
                      Компании не найдены
                    </div>
                  ) : (
                    filteredCompanies.map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => {
                          setSelectedCompany(cp);
                          setCompanySearch(getCounterpartyName(cp));
                          setShowCompanyDropdown(false);
                        }}
                        className="
                          flex w-full items-center gap-3
                          rounded-lg px-3 py-3 text-left
                          transition-colors
                          hover:bg-[var(--hover-2)]
                        "
                      >
                        <Building2 className="h-5 w-5 shrink-0 text-blue-400" />

                        <div className="min-w-0 flex-1">

                          <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                            {getCounterpartyName(cp)}
                          </p>

                          {cp.inn && (
                            <p className="mt-0.5 text-xs text-[var(--text-primary)]/45">
                              ИНН {cp.inn}
                            </p>
                          )}

                        </div>

                      </button>
                    ))
                  )}

                </div>
              )}

            </div>

          ) : (

            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-3 text-sm text-[var(--text-primary)]/55">
              Для вашей роли создание обращения пока недоступно.
            </div>

          )}
        </section>

        {/* Title */}

        <section>
          <label
            htmlFor="support-title"
            className="mb-2 block text-sm font-semibold text-[var(--text-primary)]"
          >
            Тема обращения
            <span className="ml-1 text-red-400">*</span>
          </label>

          <input
            id="support-title"
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Например: Не получается открыть проект"
            className="
              w-full rounded-xl
              border border-[var(--border-color)]
              bg-[var(--hover-1)]
              px-4 py-3 text-base
              text-[var(--text-primary)]
              outline-none transition-colors
              placeholder:text-[var(--text-primary)]/35
              focus:border-[var(--accent)]
            "
          />
        </section>

        {/* Description */}

        <section>
          <label
            htmlFor="support-description"
            className="mb-2 block text-sm font-semibold text-[var(--text-primary)]"
          >
            Описание
            <span className="ml-1 text-red-400">*</span>
          </label>

          <textarea
            id="support-description"
            required
            rows={7}
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            placeholder={
              'Опишите ваш вопрос или проблему.\n\n' +
              'Если возникла ошибка, расскажите, что вы делали перед её появлением.'
            }
            className="
              w-full resize-y rounded-xl
              border border-[var(--border-color)]
              bg-[var(--hover-1)]
              px-4 py-3 text-base leading-7
              text-[var(--text-primary)]
              outline-none transition-colors
              placeholder:text-[var(--text-primary)]/35
              focus:border-[var(--accent)]
            "
          />

          <p className="mt-2 text-xs text-[var(--text-primary)]/45">
            Чем подробнее описание, тем проще будет разобраться в ситуации.
          </p>
        </section>

        {/* Files */}

        <section>
          <label className="mb-2 block text-sm font-semibold text-[var(--text-primary)]">
            Вложения
            <span className="ml-2 font-normal text-[var(--text-primary)]/45">
              Необязательно
            </span>
          </label>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(event) => {
              addFiles(Array.from(event.target.files || []));
              event.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="
              flex w-full items-center justify-center gap-3
              rounded-xl border-2 border-dashed
              border-[var(--border-color)]
              bg-[var(--hover-1)]/40
              px-4 py-6
              text-sm text-[var(--text-primary)]/65
              transition-colors
              hover:border-blue-500/30
              hover:bg-[var(--hover-1)]
            "
          >
            <Paperclip className="h-5 w-5" />

            <span>
              Прикрепить скриншоты или документы
            </span>
          </button>

          <p className="mt-2 text-xs text-[var(--text-primary)]/40">
            До 10 файлов, не более 25 МБ каждый
          </p>

          {files.length > 0 && (
            <div className="mt-3 space-y-2">

              {files.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="
                    flex items-center gap-3
                    rounded-lg border border-[var(--border-color)]
                    bg-[var(--hover-1)]
                    px-3 py-2.5
                  "
                >
                  <FileText className="h-4 w-4 shrink-0 text-[var(--text-primary)]/50" />

                  <div className="min-w-0 flex-1">

                    <p className="truncate text-sm text-[var(--text-primary)]">
                      {file.name}
                    </p>

                    <p className="mt-0.5 text-xs text-[var(--text-primary)]/40">
                      {formatFileSize(file.size)}
                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="rounded-md p-1 text-[var(--text-primary)]/45 hover:bg-[var(--hover-2)] hover:text-red-400"
                    aria-label="Удалить файл"
                  >
                    <X className="h-4 w-4" />
                  </button>

                </div>
              ))}

            </div>
          )}
        </section>

        {/* Error */}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3">

            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />

            <p className="text-sm leading-6 text-red-400">
              {error}
            </p>

          </div>
        )}

      </div>

      {/* Submit */}

      <div className="flex justify-end border-t border-[var(--border-color)] px-6 py-4">

        <button
          type="submit"
          disabled={
            submitting ||
            !title.trim() ||
            !description.trim() ||
            !selectedCounterpartyId
          }
          className="
            inline-flex items-center gap-2
            rounded-xl bg-[var(--accent)]
            px-6 py-3
            text-sm font-semibold text-white
            transition hover:brightness-110
            disabled:cursor-not-allowed
            disabled:opacity-40
          "
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Отправляем...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Отправить обращение
            </>
          )}
        </button>

      </div>
    </form>
  );
}
