import { directories } from '@/entities/api/directories';
import { collectPages } from '@/shared/lib/pagination';
import { useEffect, useRef, useState } from 'react';
import { projectsApi, ticketsApi, contractsApi, usersApi } from '@/entities/api/client';
import type { Counterparty, Project, ProjectStageResponse } from '@/entities/types';
import type { useTicketForm } from './useTicketForm';
import { DIO_COMPANY_ID, AI_TIMEOUT_MS } from './config';
import { type SimpleUser } from './types';

export function useTicketOptions({
  isCustomer,
  returningFromDetail,
  user,
  preselectedCounterpartyId,
  selectedCounterparty,
  setSelectionType,
  setSelectedCounterparty,
  setCounterpartySearch,
  setTicketViewType,
  canSelectCounterparty,
  ticketViewType,
  selectionType,
  setProjects,
  selectedProject,
  setProjectStages,
  setSelectedStage,
  setLoadingStages,
  preselectedStageId,
  draft,
  setUsers,
  setSelectedReporter,
  setReporterSearch,
  setWorkType,
  setWorkTypeOptions,
  workTypeCounterpartyId,
  setLoadingWorkTypes,
  preselectedProjectId,
  setLoadingProjects,
  setSelectedProject,
  setProjectSearch,
  step,
  aiDoneRef,
  aiAbortRef,
  setAiTimedOut,
  titleRef,
  descriptionRef,
  setAiLoading,
  setAiSuggestion,
  setAiSuggestedTags,

  setCustomerCounterparty,
  setLoadingCounterparties,
  setCounterparties,
  setLoadingUsers,
  currentUserId,
}: ReturnType<typeof useTicketForm>) {
  // =============================================================================
  // Initial loaders
  // =============================================================================

  useEffect(() => {
    if (isCustomer && user?.counterparty_id) {
      loadCustomerCounterparty();
    }
  }, [isCustomer, user?.counterparty_id]);

  // Read the source and its own draft together. No competing restoration effects.
  const resumeBinding = returningFromDetail && !!draft;
  const projectId = resumeBinding ? draft.selectedProjectId :
    preselectedProjectId || (draft?.selectionType === 'project' ? draft.selectedProjectId : null);
  const companyId = resumeBinding ? draft.selectedCounterpartyId : preselectedCounterpartyId || draft?.selectedCounterpartyId;
  const stageId = resumeBinding ? draft.selectedStageId : preselectedStageId || draft?.selectedStageId;
  const [bindingPending, setBindingPending] = useState(Boolean(projectId || companyId));
  const [bindingError, setBindingError] = useState('');
  const [attempt, retry] = useState(0);
  const projectRequest = useRef(0);
  const userRequest = useRef(0);
  const pendingReporter = useRef(draft?.selectedReporterId);
  const pendingWorkType = useRef(draft?.workType);
  useEffect(() => {
    if (!projectId && !companyId) return;
    let stale = false;
    async function initialize() {
      setBindingPending(true);
      setBindingError('');
      try {
        const project = projectId
          ? ((await directories.project(projectId)) as Project & { stages?: ProjectStageResponse[] })
          : null;
        if (stale) return;
        const cpId = isCustomer ? user?.counterparty_id : project ? project.counterparty_id : companyId;
        if (!isCustomer && !resumeBinding && project && preselectedCounterpartyId && cpId !== preselectedCounterpartyId) throw Error();
        const stage = project?.stages?.find((item) => item.id === stageId);
        if (!resumeBinding && preselectedStageId && !stage) throw Error();
        const company = isCustomer || !cpId || cpId === DIO_COMPANY_ID ? null : await directories.company(cpId);
        if (stale) return;
        setTicketViewType(isCustomer || company ? 'counterparty' : 'company');
        setSelectionType(resumeBinding ? draft.selectionType : project ? 'project' : 'counterparty');
        setSelectedCounterparty(company);
        setCounterpartySearch(company ? cpName(company) : '');
        setSelectedProject(project);
        setProjectSearch(project ? prjName(project) : '');
        setSelectedStage(stage ?? null);
      } catch {
        if (!stale)
          setBindingError(
            'Не удалось загрузить привязку заявки. Проверьте доступ к проекту, этапу или контрагенту.',
          );
      } finally {
        if (!stale) setBindingPending(false);
      }
    }
    void initialize();
    return () => {
      stale = true;
    };
  }, [projectId, companyId, stageId, attempt, isCustomer, user?.counterparty_id]);

  useEffect(() => {
    if (canSelectCounterparty) {
      loadCounterparties();
    }
  }, [canSelectCounterparty]);

  useEffect(() => {
    if (isCustomer) return;
    if (ticketViewType === 'company') {
      // Все проекты компании Дио-Консалт
      loadProjects(DIO_COMPANY_ID);
      return;
    }

    if (ticketViewType === 'counterparty' && selectedCounterparty) {
      // Только проекты выбранного контрагента
      loadProjects(selectedCounterparty.id);
      return;
    }

    projectRequest.current++;
    setLoadingProjects(false);
    setProjects([]);
  }, [isCustomer, ticketViewType, selectedCounterparty?.id, selectionType]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (!selectedProject) {
        setProjectStages([]);
        setSelectedStage(null);
        return;
      }

      setLoadingStages(true);

      try {
        const project = (
          'stages' in selectedProject ? selectedProject : await directories.project(selectedProject.id)
        ) as Project & { stages?: ProjectStageResponse[] };

        if (cancelled) return;

        const sorted = [...(project.stages ?? [])].sort((a, b) => a.execution_order - b.execution_order);

        setProjectStages(sorted);
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load stages:', error);
          setProjectStages([]);
        }
      } finally {
        if (!cancelled) setLoadingStages(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [selectedProject?.id]);

  useEffect(() => {
    if (isCustomer) return;
    const cpId = selectedCounterparty?.id || selectedProject?.counterparty_id;

    if (cpId) {
      loadUsers(cpId);
      return;
    }

    userRequest.current++;
    setLoadingUsers(false);
    setUsers([]);
    setSelectedReporter(null);
    setReporterSearch('');
  }, [isCustomer, selectedCounterparty?.id, selectedProject?.counterparty_id]);

  useEffect(() => {
    setWorkType('');
    setWorkTypeOptions([]);

    if (!workTypeCounterpartyId) {
      setLoadingWorkTypes(false);
      return;
    }

    let cancelled = false;
    setLoadingWorkTypes(true);

    collectPages((page, size) => contractsApi.list({
        counterparty_id: workTypeCounterpartyId,
        page, size,
      }))
      .then((res) => {
        if (cancelled) return;

        const activeContracts = (res.items ?? []).filter(
          (contract) =>
            contract.status === 'Договор оформлен и подписан' ||
            contract.status === 'Подписан заказчиком, есть скан копия',
        );

        const types = new Set<string>();

        activeContracts.forEach((contract) => {
          const type = contract.type?.trim(); // вид договора, например «Сервис»
          if (type) types.add(type);
        });

        if (pendingWorkType.current && types.has(pendingWorkType.current))
          setWorkType(pendingWorkType.current);
        pendingWorkType.current = undefined;
        setWorkTypeOptions(Array.from(types).sort((a, b) => a.localeCompare(b, 'ru')));
      })
      .catch((error) => {
        console.error('Не удалось загрузить виды работ:', error);
        if (!cancelled) setWorkTypeOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingWorkTypes(false);
      });

    return () => {
      cancelled = true;
    };
  }, [workTypeCounterpartyId]);

  // =============================================================================
  // AI
  // =============================================================================

  useEffect(() => {
    if (step !== 2) {
      if (step === 1) {
        aiDoneRef.current = false;

        aiAbortRef.current?.abort();
        aiAbortRef.current = null;

        setAiTimedOut(false);
      }

      return;
    }

    if (aiDoneRef.current) return;

    const currentTitle = titleRef.current.trim();
    const currentDescription = descriptionRef.current.trim();

    if (!currentTitle || !currentDescription) return;

    aiAbortRef.current?.abort();

    const controller = new AbortController();

    aiAbortRef.current = controller;
    aiDoneRef.current = true;

    setAiLoading(true);
    setAiSuggestion(null);
    setAiTimedOut(false);

    const timeoutId = setTimeout(() => {
      if (controller.signal.aborted) return;

      setAiTimedOut(true);
      setAiLoading(false);
    }, AI_TIMEOUT_MS);

    ticketsApi
      .predict(currentTitle, currentDescription)
      .then((result) => {
        clearTimeout(timeoutId);

        if (controller.signal.aborted) return;

        setAiSuggestion(result);

        setAiSuggestedTags(result.suggested_tags || []);

        setAiLoading(false);
        setAiTimedOut(false);
      })
      .catch((error) => {
        clearTimeout(timeoutId);

        if (controller.signal.aborted) return;

        console.error('AI prediction failed:', error);

        setAiLoading(false);
        setAiTimedOut(true);
      });

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [step]);

  // =============================================================================
  // API
  // =============================================================================

  async function loadCustomerCounterparty() {
    if (!user?.counterparty_id) return;

    try {
      const cp = await directories.company(user.counterparty_id);

      setCustomerCounterparty(cp);
    } catch {
      // noop
    }
  }

  async function loadCounterparties() {
    setLoadingCounterparties(true);

    try {
      const { items } = await directories.companies();
      setCounterparties(items);
    } catch (error) {
      console.error('Не удалось загрузить контрагентов:', error);
      setCounterparties([]);
    } finally {
      setLoadingCounterparties(false);
    }
  }

  async function loadProjects(cpId: string) {
    const request = ++projectRequest.current;
    setProjects([]);
    setLoadingProjects(true);

    try {
      const response = await collectPages((page, size) => projectsApi.getByCounterparty(cpId, page, size));

      if (request === projectRequest.current) setProjects(response.items);
    } catch {
      // noop
    } finally {
      if (request === projectRequest.current) setLoadingProjects(false);
    }
  }

  async function loadProjectsForAll(): Promise<Project[]> {
    const request = ++projectRequest.current;
    setProjects([]);
    setLoadingProjects(true);

    try {
      const response = await directories.projects();

      if (request === projectRequest.current) setProjects(response.items);

      return response.items;
    } catch {
      return [];
    } finally {
      if (request === projectRequest.current) setLoadingProjects(false);
    }
  }

  async function loadUsers(cpId: string) {
    const request = ++userRequest.current;
    setUsers([]);
    setLoadingUsers(true);

    try {
      const response = await collectPages((page, size) => usersApi.getCustomers(cpId, page, size));

      const items: SimpleUser[] = response.items
        .map((customer) => ({
          id: customer.id,
          username: customer.username,
          full_name: customer.full_name,
          email: customer.email,
          role: customer.role,
        }))
        .filter((customer) => customer.id !== currentUserId)
        .filter((customer) => {
          if (!user?.email || !customer.email) return true;

          return customer.email.toLowerCase() !== user.email.toLowerCase();
        });

      if (request !== userRequest.current) return;
      setUsers(items);
      if (pendingReporter.current) {
        const restored = items.find((item) => item.id === pendingReporter.current);
        pendingReporter.current = null;
        if (restored) {
          setSelectedReporter(restored);
          setReporterSearch(uName(restored));
          return;
        }
      }

      setSelectedReporter((current) => {
        if (!current) return null;

        if (current.id === currentUserId) {
          return null;
        }

        return items.find((item) => item.id === current.id) || null;
      });
    } catch {
      // noop
    } finally {
      if (request === userRequest.current) setLoadingUsers(false);
    }
  }

  // =============================================================================
  // Names
  // =============================================================================

  const cpName = (cp: Counterparty) => cp.name || cp.legal_name || cp.inn || 'Без названия';

  const prjName = (project: Project) => `${project.key} — ${project.name}`;

  const uName = (item: SimpleUser) => item.full_name || item.username || item.email;

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return {
    cpName,
    prjName,
    loadCounterparties,
    loadProjects,
    loadProjectsForAll,
    uName,
    formatFileSize,
    bindingError,
    bindingPending,
    retryBinding: () => retry((n) => n + 1),
  };
}
