import { singleLine } from '@/shared/lib/displayText';
import { directories } from '@/entities/api/directories';
import { collectPages } from '@/shared/lib/pagination';
import { useEffect, useRef, useState, useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/entities/session/model/authStore';
import { ticketsApi, usersApi } from '@/entities/api/client';
import type {
  Counterparty,
  Project,
  ProjectStageResponse,
  TicketPriority,
  TicketTag,
  TicketType,
} from '@/entities/types';
import {
  deserializeToBlocks,
  serializeBlocks,
  type DescriptionBlock,
} from '@/features/ticket-editor/TicketEditor';
import { getDraftKey, loadDraft } from '../lib/draft';
import { type GeneralFile, type SelectionType, type TicketViewType, type SimpleUser } from './types';
import { DIO_COMPANY_ID, CAN_SELECT_COUNTERPARTY_ROLES } from './config';

// Keep local File objects only during a visit to a linked record in this tab.
let detailReturn: {
  key: string;
  draftKey: string;
  descriptionBlocks: DescriptionBlock[];
  generalFiles: GeneralFile[];
} | undefined;

export function useTicketForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { state, key } = useLocation();
  const account = useAuthStore((s) => s.user);
  const user = account as (typeof account & { id?: string; roles?: string[] }) | null;

  const isCustomer = user?.roles?.some((role) => role === 'customer' || role === 'customer_admin') ?? false;
  const pageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const preselectedCounterpartyId = searchParams.get('counterparty_id');

  const preselectedProjectId = searchParams.get('project_id');
  const preselectedStageId = searchParams.get('stage_id');
  const copyFromId = searchParams.get('copy_from');

  const currentUserId = user?.id ?? user?.user_id;

  const scope = preselectedProjectId
    ? 'project:' + preselectedProjectId + (preselectedStageId ? ':stage:' + preselectedStageId : '')
    : preselectedCounterpartyId
      ? 'counterparty:' + preselectedCounterpartyId
      : copyFromId
        ? 'copy:' + copyFromId
        : '';
  const draftKey = getDraftKey(currentUserId) + (scope ? ':' + scope : '');
  const [resume] = useState(() => detailReturn?.key === key && detailReturn.draftKey === draftKey ? detailReturn : undefined);
  useEffect(() => { detailReturn = undefined; }, []);
  const [draft] = useState(() => loadDraft(draftKey));
  function returnToOrigin() {
    if (state?.ticketOrigin === true) {
      navigate(-1);
      return;
    }
    const target = preselectedProjectId
      ? '/projects/' +
        encodeURIComponent(preselectedProjectId) +
        (preselectedStageId ? '/stages?stage_id=' + encodeURIComponent(preselectedStageId) : '')
      : preselectedCounterpartyId
        ? '/counterparties/' + encodeURIComponent(preselectedCounterpartyId)
        : '/tickets';
    navigate(target, { replace: true });
  }

  // =============================================================================
  // Main
  // =============================================================================

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState(singleLine(draft?.title || ''));

  const [descriptionBlocks, setDescriptionBlocks] = useState<DescriptionBlock[]>(
    resume ? resume.descriptionBlocks : draft?.descriptionBlocks?.length
      ? draft.descriptionBlocks
      : [
          {
            id: 'init',
            type: 'text',
            value: '',
          },
        ],
  );

  const description = serializeBlocks(descriptionBlocks);

  const [priority, setPriority] = useState<TicketPriority>(draft?.priority || 'medium');

  const [type, setType] = useState<TicketType>(draft?.type || 'Инцидент');

  const [tags, setTags] = useState<TicketTag[]>(draft?.tags || []);

  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const hasDraft = Boolean(draft);

  // =============================================================================
  // Files
  // =============================================================================

  const [generalFiles, setGeneralFiles] = useState<GeneralFile[]>(resume?.generalFiles ?? []);
  function visitDetail(path: string) {
    detailReturn = { key, draftKey, descriptionBlocks, generalFiles };
    navigate(path, { state: { fromTicketForm: true } });
  }
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // =============================================================================
  // Binding
  // =============================================================================

  const [customerCounterparty, setCustomerCounterparty] = useState<Counterparty | null>(null);

  const [selectionType, setSelectionType] = useState<SelectionType>(draft?.selectionType ?? null);
  const [ticketViewType, setTicketViewType] = useState<TicketViewType | null>(draft?.ticketViewType ?? null);

  const [selectedCounterparty, setSelectedCounterparty] = useState<Counterparty | null>(null);

  const [counterparties, setCounterparties] = useState<Counterparty[]>([]);

  const [counterpartySearch, setCounterpartySearch] = useState(draft?.counterpartySearch || '');

  const [showCounterpartyDropdown, setShowCounterpartyDropdown] = useState(false);

  const [loadingCounterparties, setLoadingCounterparties] = useState(false);

  const filteredCounterparties = useMemo(() => {
    const query = selectedCounterparty ? '' : counterpartySearch.trim().toLowerCase();

    return counterparties
      .filter((cp) => {
        if (!query) return true;

        return [cp.name, cp.legal_name, cp.inn, cp.kpp, cp.email, cp.phone].some((value) =>
          value?.toLowerCase().includes(query),
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, [counterparties, counterpartySearch, selectedCounterparty]);

  const [projects, setProjects] = useState<Project[]>([]);

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const [workType, setWorkType] = useState('');
  const [workTypeOptions, setWorkTypeOptions] = useState<string[]>([]);
  const [loadingWorkTypes, setLoadingWorkTypes] = useState(false);

  const [showWorkTypeDropdown, setShowWorkTypeDropdown] = useState(false);

  const [projectStages, setProjectStages] = useState<ProjectStageResponse[]>([]);

  const [selectedStage, setSelectedStage] = useState<ProjectStageResponse | null>(null);

  const [loadingStages, setLoadingStages] = useState(false);

  const [showStageDropdown, setShowStageDropdown] = useState(false);

  const stageDropdownRef = useRef<HTMLDivElement>(null);

  const [projectSearch, setProjectSearch] = useState(draft?.projectSearch || '');

  const [showProjectDropdown, setShowProjectDropdown] = useState(false);

  const [loadingProjects, setLoadingProjects] = useState(false);

  // =============================================================================
  // Reporter
  // =============================================================================

  const [users, setUsers] = useState<SimpleUser[]>([]);

  const [selectedReporter, setSelectedReporter] = useState<SimpleUser | null>(null);

  const [reporterSearch, setReporterSearch] = useState(draft?.reporterSearch || '');

  const [showReporterDropdown, setShowReporterDropdown] = useState(false);

  const [loadingUsers, setLoadingUsers] = useState(false);

  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // ── Предзаполнение при копировании заявки ──
  useEffect(() => {
    if (!copyFromId || draft || preselectedProjectId || preselectedCounterpartyId) return;

    let cancelled = false;

    (async () => {
      try {
        const full = (await ticketsApi.getById(copyFromId)) as Awaited<
          ReturnType<typeof ticketsApi.getById>
        > & { project_id?: string; stage_id?: string };
        if (cancelled) return;

        setTitle(`${full.title} (копия)`);

        setDescriptionBlocks(deserializeToBlocks(full.description ?? ''));

        setPriority((full.priority as TicketPriority) ?? 'medium');
        setType((full.type as TicketType) ?? 'Инцидент');

        setTags(
          (full.tags ?? []).map((tag) => ({
            name: tag.name,
            color: tag.color ?? '#94a3b8',
          })),
        );

        // Привязка
        if (full.project_id) {
          setTicketViewType('company');
          setSelectionType('project');

          try {
            const project = await directories.project(full.project_id);
            if (cancelled) return;

            setTicketViewType(
              !project.counterparty_id || project.counterparty_id === DIO_COMPANY_ID
                ? 'company'
                : 'counterparty',
            );
            setSelectedProject(project);
            const stages = (project as Project & { stages?: ProjectStageResponse[] }).stages ?? [];
            setSelectedStage(stages.find((stage) => stage.id === full.stage_id) ?? null);
            setProjectSearch(`${project.key} — ${project.name}`);

            if (project.counterparty_id) {
              try {
                const cp = await directories.company(project.counterparty_id);
                if (!cancelled) {
                  setSelectedCounterparty(cp);
                  setCounterpartySearch(cp.name || cp.legal_name || '');
                }
              } catch {
                // noop
              }
            }
          } catch {
            // noop
          }
        } else if (full.counterparty_id) {
          setTicketViewType(full.counterparty_id === DIO_COMPANY_ID ? 'company' : 'counterparty');
          setSelectionType('counterparty');

          try {
            const cp = await directories.company(full.counterparty_id);
            if (!cancelled) {
              setSelectedCounterparty(cp);
              setCounterpartySearch(cp.name || cp.legal_name || '');
            }
          } catch {
            // noop
          }
        }

        // Инициатор
        if (!isCustomer && full.reporter_id && full.reporter_id !== currentUserId && full.counterparty_id) {
          try {
            const response = await collectPages((page, size) => usersApi.getCustomers(full.counterparty_id!, page, size));
            const found = response.items.find((item) => item.id === full.reporter_id);

            if (found && !cancelled) {
              setSelectedReporter({
                id: found.id,
                username: found.username,
                full_name: found.full_name,
                email: found.email,
                role: found.role,
              });
              setReporterSearch(found.full_name || found.username || found.email);
            }
          } catch {
            // noop
          }
        }
      } catch (error) {
        console.error('Не удалось загрузить заявку для копирования:', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [copyFromId, currentUserId]);

  // =============================================================================
  // AI
  // =============================================================================

  const [aiLoading, setAiLoading] = useState(false);
  const [aiTimedOut, setAiTimedOut] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<any>(null);

  const [aiSuggestedTags, setAiSuggestedTags] = useState<TicketTag[]>([]);

  const aiDoneRef = useRef(false);
  const aiAbortRef = useRef<AbortController | null>(null);

  const titleRef = useRef(title);
  const descriptionRef = useRef(description);

  titleRef.current = title;
  descriptionRef.current = description;

  // =============================================================================
  // Other
  // =============================================================================

  const [newTagInput, setNewTagInput] = useState('');

  const [showCustomTagInput, setShowCustomTagInput] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const counterpartyDropdownRef = useRef<HTMLDivElement>(null);
  const projectDropdownRef = useRef<HTMLDivElement>(null);
  const reporterDropdownRef = useRef<HTMLDivElement>(null);


  const canSelectCounterparty =
    (!isCustomer && user?.roles?.some((role) => CAN_SELECT_COUNTERPARTY_ROLES.includes(role))) ?? false;

  const canSelectReporter = !isCustomer;

  const workTypeCounterpartyId =
    selectedProject?.counterparty_id ||
    (ticketViewType === 'company'
      ? DIO_COMPANY_ID
      : isCustomer
        ? customerCounterparty?.id
        : selectedCounterparty?.id);

  const hasDescription = descriptionBlocks.some(
    (block) =>
      (block.type === 'text' && block.value.trim().length > 0) || (block.type === 'image' && block.localFile),
  );

  return {
    currentUserId,
    user,
    selectedReporter,
    draft,
    returnToOrigin,
    visitDetail,
    returningFromDetail: !!resume,
    setStep,
    setTitle,
    setDescriptionBlocks,
    setPriority,
    setType,
    setWorkType,
    setWorkTypeOptions,
    setLoadingWorkTypes,
    setTags,
    setGeneralFiles,
    setSelectionType,
    setSelectedCounterparty,
    setSelectedProject,
    setSelectedReporter,
    setCounterpartySearch,
    setProjectSearch,
    setReporterSearch,
    setAiSuggestion,
    setAiSuggestedTags,
    setAiTimedOut,
    aiDoneRef,
    step,
    title,
    descriptionBlocks,
    priority,
    type,
    tags,
    selectionType,
    ticketViewType,
    selectedCounterparty,
    selectedProject,
    counterpartySearch,
    projectSearch,
    reporterSearch,
    draftKey,
    canSelectCounterparty,
    setProjects,
    counterpartyDropdownRef,
    setShowCounterpartyDropdown,
    projectDropdownRef,
    setShowProjectDropdown,
    reporterDropdownRef,
    setShowReporterDropdown,
    pageRef,
    isCustomer,
    preselectedCounterpartyId,
    setTicketViewType,
    setProjectStages,
    setSelectedStage,
    setLoadingStages,
    preselectedStageId,
    projectStages,
    copyFromId,
    setUsers,
    workTypeCounterpartyId,
    preselectedProjectId,
    setLoadingProjects,
    aiAbortRef,
    titleRef,
    descriptionRef,
    setAiLoading,
    setCustomerCounterparty,
    setLoadingCounterparties,
    setCounterparties,
    setLoadingUsers,
    setValidationErrors,
    newTagInput,
    setNewTagInput,
    setShowCustomTagInput,
    hasDescription,
    generalFiles,
    fileInputRef,
    setIsDraggingFiles,
    submitting,
    setSubmitting,
    selectedStage,
    customerCounterparty,
    workType,
    navigate,
    projects,
    users,
    aiSuggestedTags,
    setShowExitConfirm,
    hasDraft,
    validationErrors,
    loadingCounterparties,
    counterparties,
    showCounterpartyDropdown,
    filteredCounterparties,
    loadingProjects,
    showProjectDropdown,
    stageDropdownRef,
    setShowStageDropdown,
    loadingStages,
    showStageDropdown,
    canSelectReporter,
    loadingUsers,
    showReporterDropdown,
    loadingWorkTypes,
    workTypeOptions,
    showWorkTypeDropdown,
    setShowWorkTypeDropdown,
    isDraggingFiles,
    aiLoading,
    aiTimedOut,
    aiSuggestion,
    showCustomTagInput,
    showExitConfirm,
  };
}
