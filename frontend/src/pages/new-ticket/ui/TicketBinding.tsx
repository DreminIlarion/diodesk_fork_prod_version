import { ArrowRight, Building2, Check, CheckCircle2, ChevronDown, FolderOpen, User, X,
  Milestone } from 'lucide-react';
import type { useNewTicketModel } from '../model/useNewTicketModel';
import { SelectSearch, Dropdown, DropdownEmpty } from './SelectSearch';
import { DIO_COMPANY_ID } from '../model/config';

export function TicketBinding({ model }: { model: ReturnType<typeof useNewTicketModel> }) {
  const {
    setTicketViewType, setSelectionType, setSelectedCounterparty, setSelectedProject,
    setCounterpartySearch, setProjectSearch, setSelectedStage, setProjectStages,
    ticketViewType, counterpartyDropdownRef, counterpartySearch, loadingCounterparties,
    selectedCounterparty, setShowCounterpartyDropdown, counterparties,
    loadCounterparties, showCounterpartyDropdown, filteredCounterparties,
    selectCounterparty, cpName, navigate, selectionType, projectDropdownRef,
    projectSearch, loadingProjects, selectedProject, setShowProjectDropdown, projects,
    loadProjects, loadProjectsForAll, showProjectDropdown, filteredProjects,
    selectProject, stageDropdownRef, setShowStageDropdown, selectedStage, loadingStages,
    projectStages, showStageDropdown, canSelectReporter, reporterDropdownRef,
    selectedReporter, reporterSearch, actualReporter, loadingUsers, setReporterSearch,
    setSelectedReporter, setShowReporterDropdown, showReporterDropdown,
    currentUserAsReporter, uName, filteredUsers
  } = model;

  return (
    <>
      {/* ═══ Вид заявки ═══ */}
      <section data-field="kind">
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">
            Вид заявки
          </h2>
          <p className="mt-1 text-base text-[var(--text-primary)]/50">
            От кого поступило обращение?
          </p>
        </div>

        <div className="grid gap-3 ">
          {/* Заявка контрагента */}
          <button
            type="button" aria-pressed={ticketViewType === 'counterparty'}
            onClick={() => {
              if(ticketViewType==='counterparty')return;
              setTicketViewType('counterparty');
              setSelectionType(null);
              setSelectedCounterparty(null);
              setSelectedProject(null);
              setCounterpartySearch('');
              setProjectSearch('');
              setSelectedStage(null);
              setProjectStages([]);
            }}
            className={`
            flex min-h-[84px] items-center gap-4
            rounded-xl border px-5 text-left transition
            ${ticketViewType === 'counterparty'
                ? 'border-blue-500/50 bg-blue-500/10'
                : 'border-[var(--border-color)] bg-[var(--hover-1)]/50 hover:bg-[var(--hover-1)]'}
          `}
          >
            <Building2
              className={`h-7 w-7 shrink-0 ${ticketViewType === 'counterparty'
                ? 'text-blue-400'
                : 'text-[var(--text-primary)]/45'
                }`}
            />
            <div className="min-w-0 flex-1">
              <div className="text-base font-semibold text-[var(--text-primary)]">
                Заявка контрагента
              </div>
              <div className="text-sm text-[var(--text-primary)]/45">
                Обращение от клиента
              </div>
            </div>
            {ticketViewType === 'counterparty' && (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-400" />
            )}
          </button>

          {/* Заявка компании */}
          <button
            type="button" aria-pressed={ticketViewType === 'company'}
            onClick={() => {
              if(ticketViewType==='company')return;
              setTicketViewType('company');
              setSelectionType(null);
              setSelectedCounterparty(null);
              setSelectedProject(null);
              setCounterpartySearch('');
              setProjectSearch('');
              setSelectedStage(null);
              setProjectStages([]);
            }}
            className={`
            flex min-h-[84px] items-center gap-4
            rounded-xl border px-5 text-left transition
            ${ticketViewType === 'company'
                ? 'border-emerald-500/50 bg-emerald-500/10'
                : 'border-[var(--border-color)] bg-[var(--hover-1)]/50 hover:bg-[var(--hover-1)]'}
          `}
          >
            <FolderOpen
              className={`h-7 w-7 shrink-0 ${ticketViewType === 'company'
                ? 'text-emerald-400'
                : 'text-[var(--text-primary)]/45'
                }`}
            />
            <div className="min-w-0 flex-1">
              <div className="text-base font-semibold text-[var(--text-primary)]">
                Заявка компании
              </div>
              <div className="text-sm text-[var(--text-primary)]/45">
                Внутренняя заявка
              </div>
            </div>
            {ticketViewType === 'company' && (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
            )}
          </button>
        </div>
      </section>

      {/* ═══ Контрагент (сразу после выбора "Заявка контрагента") ═══ */}
      {ticketViewType === 'counterparty' && (
        <section data-field="company">
          <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
            Контрагент <span className="ml-1 text-red-400">*</span>
          </label>

          <div className="flex items-center gap-2">
            <div ref={counterpartyDropdownRef} className="relative flex-1">
              <SelectSearch
                value={counterpartySearch}
                loading={loadingCounterparties}
                placeholder="Название или ИНН"
                onChange={(value) => {
                  setCounterpartySearch(value);
                  if (selectedCounterparty) {
                    setSelectedCounterparty(null);
                    setSelectedProject(null);
                    setProjectSearch('');
                    setSelectedStage(null);
                    setProjectStages([]);
                  }
                  setShowCounterpartyDropdown(true);
                }}
                onFocus={() => {
                  setShowCounterpartyDropdown(true);
                  if (!counterparties.length) loadCounterparties();
                }}
              />

              {showCounterpartyDropdown && (
                <Dropdown>
                  {loadingCounterparties ? (
                    <DropdownEmpty>Загружаем контрагентов...</DropdownEmpty>
                  ) : filteredCounterparties.length === 0 ? (
  <DropdownEmpty>
    {counterpartySearch.trim()
      ? 'По запросу ничего не найдено'
      : 'Контрагенты не найдены'}
  </DropdownEmpty>
) : (
  filteredCounterparties.map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => selectCounterparty(cp)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--hover-2)]"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                          <Building2 className="h-5 w-5 text-blue-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-base font-medium text-[var(--text-primary)]">
                            {cpName(cp)}
                          </div>
                          {cp.inn && (
                            <div className="text-sm text-[var(--text-primary)]/45">
                              ИНН {cp.inn}
                            </div>
                          )}
                        </div>
                        {selectedCounterparty?.id === cp.id && (
                          <Check className="h-5 w-5 text-emerald-400" />
                        )}
                      </button>
                    ))
                  )}
                </Dropdown>
              )}
            </div>

            {selectedCounterparty && (
              <button
                type="button"
                onClick={() => navigate(`/counterparties/${selectedCounterparty.id}`)}
                title="Перейти к контрагенту"
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center
             rounded-xl border border-[var(--border-color)]
             bg-[var(--hover-1)] text-[var(--text-primary)]/60
             transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--accent)]"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* ═══ Компания (с кнопкой «Перейти») ═══ */}
      {ticketViewType === 'company' && (
        <section data-field="internal">
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-5 py-4">
              <Building2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <p className="text-base font-medium text-[var(--text-primary)]">
                  Дио-Консалт
                </p>
                <p className="text-sm text-[var(--text-primary)]/50">
                  Заявка будет привязана к компании
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/counterparties/${DIO_COMPANY_ID}`)}
              title="Перейти к компании"
              className="flex h-[68px] w-[52px] shrink-0 items-center justify-center
       rounded-xl border border-[var(--border-color)]
       bg-[var(--hover-1)] text-[var(--text-primary)]/60
       transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--accent)]"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </section>
      )}

      {/* ═══ Привязка заявки ═══ */}
      {ticketViewType !== null && (
        <section data-field="binding">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Привязка заявки
            </h2>
            <p className="mt-1 text-base text-[var(--text-primary)]/50">
              {ticketViewType === 'company'
                ? 'Проект компании или прочая заявка'
                : 'Проект контрагента или прочая заявка'}
            </p>
          </div>

          <div className="grid gap-3 ">
            <button
              type="button"
              onClick={() => {
                if(selectionType==='project')return;
                setSelectionType('project');
                setSelectedProject(null);
                setSelectedStage(null);
                setProjectStages([]);
              }}
              className={`
              flex min-h-[64px] items-center gap-3
              rounded-xl border px-4 text-left transition
              ${selectionType === 'project'
                  ? 'border-amber-500/50 bg-amber-500/10'
                  : 'border-[var(--border-color)] bg-[var(--hover-1)]/50 hover:bg-[var(--hover-1)]'}
            `}
            >
              <FolderOpen
                className={`h-6 w-6 shrink-0 ${selectionType === 'project'
                  ? 'text-amber-400'
                  : 'text-[var(--text-primary)]/45'
                  }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold text-[var(--text-primary)]">
                  Заявка по проекту
                </div>
                <div className="text-sm text-[var(--text-primary)]/45">
                  Привязать к проекту
                </div>
              </div>
              {selectionType === 'project' && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-amber-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectionType('counterparty');
                setSelectedProject(null);
              }}
              className={`
              flex min-h-[64px] items-center gap-3
              rounded-xl border px-4 text-left transition
              ${selectionType === 'counterparty'
                  ? 'border-blue-500/50 bg-blue-500/10'
                  : 'border-[var(--border-color)] bg-[var(--hover-1)]/50 hover:bg-[var(--hover-1)]'}
            `}
            >
              <Building2
                className={`h-6 w-6 shrink-0 ${selectionType === 'counterparty'
                  ? 'text-blue-400'
                  : 'text-[var(--text-primary)]/45'
                  }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold text-[var(--text-primary)]">
                  Прочая заявка
                </div>
                <div className="text-sm text-[var(--text-primary)]/45">
                  {ticketViewType === 'company'
                    ? 'Привязать к компании Дио-Консалт'
                    : 'Привязать к контрагенту'}
                </div>
              </div>
              {selectionType === 'counterparty' && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-400" />
              )}
            </button>
          </div>

          {/* Проект — если выбрали «по проекту» */}
          {selectionType === 'project' && (
            <div data-field="project" className="mt-5">
              <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
                {ticketViewType === 'company' ? 'Проект компании' : 'Проект контрагента'}
                <span className="ml-1 text-red-400">*</span>
              </label>

              <div className="flex items-center gap-2">
                <div ref={projectDropdownRef} className="relative flex-1">
                  <SelectSearch
                    value={projectSearch}
                    loading={loadingProjects}
                    placeholder="Название или код проекта"
                    onChange={(value) => {
                      setProjectSearch(value);
                      if (selectedProject) setSelectedProject(null);
                      setShowProjectDropdown(true);
                    }}
                    onFocus={() => {
                      setShowProjectDropdown(true);
                      if (!projects.length) {
                        if (ticketViewType === 'company') {
                          loadProjects(DIO_COMPANY_ID);
                        } else if (selectedCounterparty) {
                          loadProjects(selectedCounterparty.id);
                        } else {
                          loadProjectsForAll();
                        }
                      }
                    }}
                  />

                  {showProjectDropdown && (
                    <Dropdown>
                      {loadingProjects ? (
                        <DropdownEmpty>Загружаем проекты...</DropdownEmpty>
                      ) : filteredProjects.length === 0 ? (
                        <DropdownEmpty>Проекты не найдены</DropdownEmpty>
                      ) : (
                        filteredProjects.map((project) => (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => selectProject(project)}
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--hover-2)]"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                              <FolderOpen className="h-5 w-5 text-amber-400" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-base font-medium text-[var(--text-primary)]">
                                {project.name}
                              </div>
                              <div className="text-sm text-[var(--text-primary)]/45">
                                {project.key}
                              </div>
                            </div>
                            {selectedProject?.id === project.id && (
                              <Check className="h-5 w-5 text-emerald-400" />
                            )}
                          </button>
                        ))
                      )}
                    </Dropdown>
                  )}
                </div>

                {selectedProject && (
                  <button
                    type="button"
                    onClick={() => navigate(`/projects/${selectedProject.id}`)}
                    title="Перейти к проекту"
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center
                 rounded-xl border border-[var(--border-color)]
                 bg-[var(--hover-1)] text-[var(--text-primary)]/60
                 transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--accent)]"
                  >
                    <ArrowRight className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
)}
                    {/* Этап — если выбран проект */}
          {selectionType === 'project' && selectedProject && (
            <div className="mt-5">
              <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
                Этап проекта
                <span className="ml-2 text-sm font-normal text-[var(--text-primary)]/45">
                  (необязательно)
                </span>
              </label>

              <div ref={stageDropdownRef} className="relative">
                <button data-control aria-expanded={showStageDropdown}
                  type="button"
                  onClick={() => setShowStageDropdown((v) => !v)}
                  className="
      flex h-[52px] w-full items-center justify-between gap-3
      rounded-xl border border-[var(--border-color)]
      bg-[var(--hover-1)] px-4
      text-left transition-colors
      hover:border-[var(--accent)]/40
    "
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Milestone className="h-5 w-5 shrink-0 text-[var(--text-primary)]/45" />
                    <span className="truncate text-base text-[var(--text-primary)]">
                      {selectedStage
                        ? `${selectedStage.execution_order}. ${selectedStage.name}`
                        : loadingStages
                          ? 'Загружаем этапы...'
                          : projectStages.length === 0
                            ? 'В проекте нет этапов'
                            : 'Выберите этап'}
                    </span>
                  </div>

                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[var(--text-primary)]/45 transition-transform ${showStageDropdown ? 'rotate-180' : ''
                      }`}
                  />
                </button>

                {showStageDropdown && projectStages.length > 0 && (
                  <Dropdown>
                    {/* Сбросить выбор */}
                    {selectedStage && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStage(null);
                          setShowStageDropdown(false);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--hover-2)]"
                      >
                        <X className="h-4 w-4 text-[var(--text-primary)]/45" />
                        <span className="text-base text-[var(--text-primary)]/60">
                          Без этапа
                        </span>
                      </button>
                    )}

                    {projectStages.map((stage) => (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => {
                          setSelectedStage(stage);
                          setShowStageDropdown(false);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--hover-2)]"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                          <Milestone className="h-5 w-5 text-amber-400" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="truncate text-base font-medium text-[var(--text-primary)]">
                            {stage.name}
                          </div>
                          <div className="text-sm text-[var(--text-primary)]/45">
                            Этап {stage.execution_order} · {stage.status}
                          </div>
                        </div>

                        {selectedStage?.id === stage.id && (
                          <Check className="h-5 w-5 text-emerald-400" />
                        )}
                      </button>
                    ))}
                  </Dropdown>
                )}
              </div>
            </div>
          )}


          {/* Если «Прочая» и вид = контрагент — показываем выбранного контрагента */}
          {selectionType === 'counterparty' &&
            ticketViewType === 'counterparty' &&
            selectedCounterparty && (
              <div className="mt-5 rounded-xl border border-blue-500/25 bg-blue-500/[0.06] px-5 py-4">
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-blue-400" />
                  <div>
                    <p className="text-base font-medium text-[var(--text-primary)]">
                      {cpName(selectedCounterparty)}
                    </p>
                    <p className="text-sm text-[var(--text-primary)]/50">
                      Заявка будет привязана к этому контрагенту
                    </p>
                  </div>
                </div>
              </div>
            )}
        </section>
      )}

      {/* ═══ Инициатор — всегда, если canSelectReporter ═══ */}
      {canSelectReporter && ticketViewType !== null && (
        <section data-field="reporter">
          <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
            Инициатор <span className="ml-1 text-red-400">*</span>
          </label>

          <div ref={reporterDropdownRef} className="relative">
            <SelectSearch
              value={
                selectedReporter
                  ? reporterSearch
                  : reporterSearch ||
                  actualReporter?.full_name ||
                  actualReporter?.username ||
                  actualReporter?.email ||
                  ''
              }
              loading={loadingUsers}
              placeholder="Выберите инициатора"
              onChange={(value) => {
                setReporterSearch(value);
                if (selectedReporter) setSelectedReporter(null);
                setShowReporterDropdown(true);
              }}
              onFocus={() => {
                if (!selectedReporter) setReporterSearch('');
                setShowReporterDropdown(true);
              }}
            />

            {showReporterDropdown && (
              <Dropdown>
                {currentUserAsReporter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReporter(null);
                      setReporterSearch(
                        currentUserAsReporter.full_name ||
                        currentUserAsReporter.username ||
                        currentUserAsReporter.email,
                      );
                      setShowReporterDropdown(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--hover-2)]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                      <User className="h-5 w-5 text-emerald-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-base font-medium text-[var(--text-primary)]">
                        {uName(currentUserAsReporter)}
                      </div>
                      <div className="truncate text-sm text-[var(--text-primary)]/45">
                        {currentUserAsReporter.email}
                      </div>
                    </div>
                    {!selectedReporter && (
                      <Check className="h-5 w-5 text-emerald-400" />
                    )}
                  </button>
                )}

                {loadingUsers ? (
                  <DropdownEmpty>Загружаем пользователей...</DropdownEmpty>
                ) : filteredUsers.length === 0 ? (
                  reporterSearch ? (
                    <DropdownEmpty>Пользователи не найдены</DropdownEmpty>
                  ) : null
                ) : (
                  filteredUsers.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedReporter(item);
                        setReporterSearch(uName(item));
                        setShowReporterDropdown(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--hover-2)]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                        <User className="h-5 w-5 text-[var(--text-primary)]/45" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-base font-medium text-[var(--text-primary)]">
                          {uName(item)}
                        </div>
                        <div className="truncate text-sm text-[var(--text-primary)]/45">
                          {item.email}
                        </div>
                      </div>
                      {selectedReporter?.id === item.id && (
                        <Check className="h-5 w-5 text-emerald-400" />
                      )}
                    </button>
                  ))
                )}
              </Dropdown>
            )}
          </div>
        </section>
      )}
    </>
  );
}
