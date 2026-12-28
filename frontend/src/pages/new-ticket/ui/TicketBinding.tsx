import { ArrowRight, Building2, Check, ChevronDown, FolderOpen, User, X,
  Milestone } from 'lucide-react';
import type { useNewTicketModel } from '../model/useNewTicketModel';
import { SelectSearch, Dropdown, DropdownEmpty } from './SelectSearch';
import { DIO_COMPANY_ID, stageStatusLabel } from '../model/config';

export function TicketBinding({ model }: { model: ReturnType<typeof useNewTicketModel> }) {
  const {
    setTicketViewType, setSelectionType, setSelectedCounterparty, setSelectedProject,
    setCounterpartySearch, setProjectSearch, setSelectedStage, setProjectStages,
    ticketViewType, counterpartyDropdownRef, counterpartySearch, loadingCounterparties,
    selectedCounterparty, setShowCounterpartyDropdown, counterparties,
    loadCounterparties, showCounterpartyDropdown, filteredCounterparties,
    selectCounterparty, cpName, selectionType, projectDropdownRef,
    projectSearch, loadingProjects, selectedProject, setShowProjectDropdown, projects,
    loadProjects, loadProjectsForAll, showProjectDropdown, filteredProjects,
    selectProject, stageDropdownRef, setShowStageDropdown, selectedStage, loadingStages,
    projectStages, showStageDropdown, canSelectReporter, reporterDropdownRef,
    selectedReporter, reporterSearch, actualReporter, loadingUsers, setReporterSearch,
    setSelectedReporter, setShowReporterDropdown, showReporterDropdown,
    currentUserAsReporter, uName, filteredUsers
  } = model;

  function resetProject() {
    setSelectedProject(null);
    setProjectSearch('');
    setSelectedStage(null);
    setProjectStages([]);
    setShowStageDropdown(false);
    setShowProjectDropdown(false);
  }

  function changeSource(source: 'counterparty' | 'company') {
    if (source === ticketViewType) return;
    setTicketViewType(source);
    setSelectionType(null);
    setSelectedCounterparty(null);
    setCounterpartySearch('');
    setSelectedReporter(null);
    setReporterSearch('');
    resetProject();
  }

  return (
    <>
      <section data-field="kind">
        <h2>Вид заявки</h2>
        <div className="nt-switch" role="group" aria-label="Вид заявки">
          <button type="button" aria-pressed={ticketViewType==='counterparty'}
            onClick={()=>changeSource('counterparty')}><Building2 size={17}/>От контрагента</button>
          <button type="button" aria-pressed={ticketViewType==='company'}
            onClick={()=>changeSource('company')}><User size={17}/>Внутренняя</button>
        </div>
      </section>

      {/* ═══ Контрагент (сразу после выбора "Заявка контрагента") ═══ */}
      {ticketViewType === 'counterparty' && (
        <section data-field="company">
          <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
            Контрагент <span className="ml-1 text-red-400">*</span>
          </label>

          <div className="flex items-center gap-2">
            <div ref={counterpartyDropdownRef} className="relative min-w-0 flex-1">
              <SelectSearch
                clearLabel="Очистить контрагента"
                value={counterpartySearch}
                loading={loadingCounterparties}
                placeholder="Название или ИНН"
                onChange={(value) => {
                  setCounterpartySearch(value);
                  if (selectedCounterparty) {
                    setSelectedCounterparty(null);
                    resetProject();
                    setSelectedReporter(null);
                    setReporterSearch('');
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
                        onClick={() => {
                          if (selectedCounterparty?.id !== cp.id) {
                            resetProject();
                            setSelectedReporter(null);
                            setReporterSearch('');
                          }
                          selectCounterparty(cp);
                        }}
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
                onClick={() => model.visitDetail(`/counterparties/${selectedCounterparty.id}`)}
                title="Перейти к контрагенту"
                className="nt-detail-link flex h-[52px] w-[52px] shrink-0 items-center justify-center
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
          {counterparties.some(cp => cp.id === DIO_COMPANY_ID) ?
          <button type="button" onClick={()=>model.visitDetail('/counterparties/'+DIO_COMPANY_ID)}
            title="Перейти к контрагенту"><Building2 size={16}/>Дио-Консалт<ArrowRight size={16}/></button> :
          <span className="flex items-center gap-2 text-sm"><Building2 size={16}/>Дио-Консалт</span>}
        </section>
      )}

      {/* ═══ Привязка заявки ═══ */}
      {ticketViewType !== null && (
        <section data-field="binding">
          <div className="nt-project-switch">
            <h3>Заявка относится к проекту?</h3>
            <div className="nt-switch" role="group" aria-label="Заявка относится к проекту?">
              <button type="button" aria-pressed={selectionType==='project'} onClick={()=>{
                if (selectionType==='project') return;
                setSelectionType('project');
                resetProject();
              }}>Да</button>
              <button type="button" aria-pressed={selectionType==='counterparty'} onClick={()=>{
                if (selectionType==='counterparty') return;
                setSelectionType('counterparty');
                resetProject();
              }}>Нет</button>
            </div>
          </div>
          {/* Проект — если выбрали «по проекту» */}
          {selectionType === 'project' && (
            <div data-field="project" className="nt-binding-field">
              <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
                {ticketViewType === 'company' ? 'Проект Дио-Консалт' : 'Проект контрагента'}
                <span className="ml-1 text-red-400">*</span>
              </label>

              <div className="flex items-center gap-2">
                <div ref={projectDropdownRef} className="relative min-w-0 flex-1">
                  <SelectSearch
                    clearLabel="Очистить проект"
                    value={projectSearch}
                    loading={loadingProjects}
                    placeholder="Название или код проекта"
                    onChange={(value) => {
                      setProjectSearch(value);
                      if (selectedProject) {
                        setSelectedProject(null);
                        setSelectedStage(null);
                        setProjectStages([]);
                      }
                      setShowProjectDropdown(true);
                    }}
                    onFocus={() => {
                      setShowProjectDropdown(true);
                      if (!projects.length && !loadingProjects) {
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
                    onClick={() => model.visitDetail(`/projects/${selectedProject.id}`)}
                    title="Перейти к проекту"
                    className="nt-detail-link flex h-[52px] w-[52px] shrink-0 items-center justify-center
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
            <div className="nt-binding-field">
              <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
                Этап проекта
                <span className="ml-2 text-sm font-normal text-[var(--text-primary)]/45">
                  (необязательно)
                </span>
              </label>

              <div ref={stageDropdownRef} className="relative">
                <button data-control disabled={loadingStages || !projectStages.length} aria-expanded={showStageDropdown}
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
                            : 'Без этапа'}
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
                            Этап {stage.execution_order} · {stageStatusLabel(stage.status)}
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
