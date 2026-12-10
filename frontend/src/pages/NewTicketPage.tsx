import { useEffect, useRef, useState,useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Edit3,
  File,
  FileText,
  Flame,
  FolderOpen,
  HelpCircle,
  Loader2,
  MessageSquare,
  Plus,
  Search,
  SignalHigh,
  SignalLow,
  SignalMedium,
  Trash2,
  Upload,
  User,
  X,
  Zap,
  Milestone,
} from 'lucide-react';

import { useAuthStore } from '../stores/authStore';
import {
  counterpartiesApi,
  projectsApi,
  ticketsApi,
  contractsApi,
  usersApi,
} from '../api/client';
import { attachmentsApi } from '../api/attachments';


import type {
  Counterparty,
  Project,
  ProjectStageResponse,
  TicketPriority,
  TicketTag,
  TicketType,
} from '../types';

import { SpellCheckField } from '../components/helpers/SpellCheckField';
import { renderInlineFormatting } from '../components/helpers/TicketDescriptionContent';
import {
  TicketEditor,
  deserializeToBlocks,
  serializeBlocks,
  type DescriptionBlock,
} from '../components/helpers/TicketEditor';

// =============================================================================
// Constants
// =============================================================================

const AI_TIMEOUT_MS = 5000;
const MAX_FILES = 10;
const MAX_FILE_SIZE = 25 * 1024 * 1024;

const PRIORITIES = [
  {
    value: 'low',
    label: 'Низкий',
    desc: 'Можно выполнить планово',
    icon: SignalLow,
    iconColor: 'text-emerald-400',
    selected: 'border-emerald-500/50 bg-emerald-500/10',
  },
  {
    value: 'medium',
    label: 'Средний',
    desc: 'Стандартный приоритет',
    icon: SignalMedium,
    iconColor: 'text-yellow-400',
    selected: 'border-yellow-500/50 bg-yellow-500/10',
  },
  {
    value: 'high',
    label: 'Высокий',
    desc: 'Требует внимания',
    icon: SignalHigh,
    iconColor: 'text-orange-400',
    selected: 'border-orange-500/50 bg-orange-500/10',
  },
  {
    value: 'critical',
    label: 'Критический',
    desc: 'Нужна срочная реакция',
    icon: Flame,
    iconColor: 'text-red-400',
    selected: 'border-red-500/50 bg-red-500/10',
  },
] as const;

const TICKET_TYPES = [
  {
    value: 'Инцидент',
    label: 'Инцидент',
    desc: 'Сбой или ошибка',
    icon: AlertTriangle,
    color: 'text-red-400',
  },
  {
    value: 'Запрос на услугу',
    label: 'Запрос на услугу',
    desc: 'Стандартная услуга',
    icon: CheckCircle,
    color: 'text-blue-400',
  },
  {
    value: 'Консультация',
    label: 'Консультация',
    desc: 'Вопрос или консультация',
    icon: HelpCircle,
    color: 'text-gray-400',
  },
  {
    value: 'Жалоба',
    label: 'Жалоба',
    desc: 'Жалоба клиента',
    icon: AlertTriangle,
    color: 'text-orange-400',
  },
  {
    value: 'Задача',
    label: 'Задача',
    desc: 'Планируемая работа',
    icon: CheckCircle,
    color: 'text-emerald-400',
  },
  {
    value: 'Проблема',
    label: 'Проблема',
    desc: 'Поиск корневой причины',
    icon: AlertTriangle,
    color: 'text-yellow-400',
  },
  {
    value: 'Запрос на изменение',
    label: 'Запрос на изменение',
    desc: 'Изменение системы',
    icon: Edit3,
    color: 'text-blue-400',
  },
  {
    value: 'Улучшение',
    label: 'Улучшение',
    desc: 'Улучшение функциональности',
    icon: Zap,
    color: 'text-emerald-400',
  },
  {
    value: 'Прочее',
    label: 'Прочее',
    desc: 'Другая категория',
    icon: MessageSquare,
    color: 'text-gray-400',
  },
] as const;

//теги
const PRESET_TAGS: TicketTag[] = [
  { name: 'Ошибка', color: '#ea580c' },
  { name: 'Доработка', color: '#059669' },
  { name: 'Интеграция', color: '#2563eb' },
  { name: 'Обучение', color: '#16a34a' },

  { name: 'Доступы', color: '#ca8a04' },
  { name: 'Отчёты', color: '#0891b2' },
  { name: 'Обмен данными', color: '#7c3aed' },
  { name: 'Настройка', color: '#64748b' },
];

const CAN_SELECT_COUNTERPARTY_ROLES = [
  'admin',
  'support_agent',
  'support_manager',
  'executor',
];

type SelectionType = 'project' | 'counterparty' | null;

type TicketViewType = 'counterparty' | 'company';

const DIO_COMPANY_ID = '257a8c2a-0535-47b4-9094-a1e133bb00c9';




// =============================================================================
// Types
// =============================================================================

interface GeneralFile {
  id: string;
  file: File;
  preview?: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

interface SimpleUser {
  id: string;
  username: string;
  full_name: string | null;
  email: string;
  role?: string;
}

interface DraftData {
  step: number;
  title: string;
  descriptionBlocks: DescriptionBlock[];
  priority: TicketPriority;
  type: TicketType;
  tags: TicketTag[];

  ticketViewType: TicketViewType | null;

  selectionType: SelectionType;

  selectedCounterpartyId: string | null;
  selectedCounterpartyName: string | null;

  selectedProjectId: string | null;
  selectedProjectName: string | null;

  selectedReporterId: string | null;
  selectedReporterName: string | null;

  counterpartySearch: string;
  projectSearch: string;
  reporterSearch: string;

  savedAt: number;
  userId: string;
}

// =============================================================================
// Draft
// =============================================================================

function getDraftKey(userId: string | undefined) {
  return userId
    ? `new_ticket_draft:${userId}`
    : 'new_ticket_draft:anonymous';
}

function saveDraft(data: DraftData, key: string) {
  try {
    const cleanBlocks = data.descriptionBlocks.map((block) => {
      if (block.type === 'image') {
        return {
          id: block.id,
          type: 'image' as const,
          value: block.value,
        };
      }

      return { ...block };
    });

    localStorage.setItem(
      key,
      JSON.stringify({
        ...data,
        descriptionBlocks: cleanBlocks,
      }),
    );
  } catch {
    // noop
  }
}

function loadDraft(key: string): DraftData | null {
  try {
    const raw = localStorage.getItem(key);

    if (!raw) return null;

    const data = JSON.parse(raw) as DraftData;

    if (Date.now() - data.savedAt > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(key);
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

function clearDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // noop
  }
}

// =============================================================================
// Select input
// =============================================================================

function SelectSearch({
  value,
  placeholder,
  loading,
  onChange,
  onFocus,
}: {
  value: string;
  placeholder: string;
  loading?: boolean;
  onChange: (value: string) => void;
  onFocus?: () => void;
}) {
  return (
    <div
      className="
        group flex h-[52px] w-full items-center
        overflow-hidden rounded-xl
        border border-[var(--border-color)]
        bg-[var(--hover-1)]
        transition-colors
        focus-within:border-[var(--accent)]
      "
    >
      <div className="flex h-full w-12 shrink-0 items-center justify-center">
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]/45" />
        ) : (
          <Search className="h-5 w-5 text-[var(--text-primary)]/45" />
        )}
      </div>

      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        className="
          h-full min-w-0 flex-1
          !border-0 !bg-transparent !p-0
          text-base text-[var(--text-primary)]
          !outline-none !ring-0
          placeholder:text-[var(--text-primary)]/35
        "
        style={{
          border: 'none',
          outline: 'none',
          boxShadow: 'none',
          background: 'transparent',
          WebkitAppearance: 'none',
          appearance: 'none',
        }}
      />


    </div>
  );
}

function Dropdown({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="
        absolute left-0 right-0 top-full z-50 mt-2
        max-h-80 overflow-y-auto
        rounded-xl border border-[var(--border-color)]
        bg-[var(--bg-primary)]
        p-1.5 shadow-2xl
      "
    >
      {children}
    </div>
  );
}

function DropdownEmpty({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="px-4 py-7 text-center text-base text-[var(--text-primary)]/45">
      {children}
    </div>
  );
}

// =============================================================================
// Component
// =============================================================================

export default function NewTicketPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { user } = useAuthStore();

  const pageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const preselectedCounterpartyId =
    searchParams.get('counterparty_id');

  const preselectedProjectId = searchParams.get('project_id');
    const preselectedStageId = searchParams.get('stage_id');
    const copyFromId = searchParams.get('copy_from');

  const currentUserId = user?.id ?? user?.user_id;

  const draftKey = getDraftKey(currentUserId);
  const draft = useRef(loadDraft(draftKey));

  // =============================================================================
  // Main
  // =============================================================================

  const [step, setStep] = useState(draft.current?.step || 1);
  const [title, setTitle] = useState(draft.current?.title || '');

  const [descriptionBlocks, setDescriptionBlocks] =
    useState<DescriptionBlock[]>(
      draft.current?.descriptionBlocks?.length
        ? draft.current.descriptionBlocks
        : [
          {
            id: 'init',
            type: 'text',
            value: '',
          },
        ],
    );

  const description = serializeBlocks(descriptionBlocks);

  const [priority, setPriority] = useState<TicketPriority>(
    draft.current?.priority || 'medium',
  );

  const [type, setType] = useState<TicketType>(
    draft.current?.type || 'Инцидент',
  );

  const [tags, setTags] = useState<TicketTag[]>(
    draft.current?.tags || [],
  );

  const [validationErrors, setValidationErrors] =
    useState<string[]>([]);

  const [hasDraft, setHasDraft] = useState(Boolean(draft.current));

  // =============================================================================
  // Files
  // =============================================================================

  const [generalFiles, setGeneralFiles] = useState<GeneralFile[]>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // =============================================================================
  // Binding
  // =============================================================================

  const [customerCounterparty, setCustomerCounterparty] =
    useState<Counterparty | null>(null);

  const [selectionType, setSelectionType] = useState<SelectionType>(
    draft.current?.selectionType ?? null,
  );
  const [ticketViewType, setTicketViewType] = useState<TicketViewType | null>(
    draft.current?.ticketViewType ?? null,
  );

  const [selectedCounterparty, setSelectedCounterparty] =
    useState<Counterparty | null>(null);

  const [counterparties, setCounterparties] =
    useState<Counterparty[]>([]);

  const [counterpartySearch, setCounterpartySearch] = useState(
    draft.current?.counterpartySearch || '',
  );

  const [showCounterpartyDropdown, setShowCounterpartyDropdown] =
    useState(false);

  const [loadingCounterparties, setLoadingCounterparties] =
    useState(false);

    const filteredCounterparties = useMemo(() => {
  const query = counterpartySearch.trim().toLowerCase();

  return counterparties
    .filter((cp) => {
      if (!query) return true;

      return [
        cp.name,
        cp.legal_name,
        cp.inn,
        cp.kpp,
        cp.email,
        cp.phone,
      ].some((value) => value?.toLowerCase().includes(query));
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}, [counterparties, counterpartySearch]);




  const [projects, setProjects] = useState<Project[]>([]);

  const [selectedProject, setSelectedProject] =
    useState<Project | null>(null);

  const [workType, setWorkType] = useState('');
const [workTypeOptions, setWorkTypeOptions] = useState<string[]>([]);
const [loadingWorkTypes, setLoadingWorkTypes] = useState(false);


const [showWorkTypeDropdown, setShowWorkTypeDropdown] = useState(false);


  const [projectStages, setProjectStages] =
    useState<ProjectStageResponse[]>([]);

  const [selectedStage, setSelectedStage] =
    useState<ProjectStageResponse | null>(null);

  const [loadingStages, setLoadingStages] = useState(false);

  const [showStageDropdown, setShowStageDropdown] = useState(false);

  const stageDropdownRef = useRef<HTMLDivElement>(null);

  const [projectSearch, setProjectSearch] = useState(
    draft.current?.projectSearch || '',
  );

  const [showProjectDropdown, setShowProjectDropdown] =
    useState(false);

  const [loadingProjects, setLoadingProjects] = useState(false);

  // =============================================================================
  // Reporter
  // =============================================================================

  const [users, setUsers] = useState<SimpleUser[]>([]);

  const [selectedReporter, setSelectedReporter] =
    useState<SimpleUser | null>(null);

  const [reporterSearch, setReporterSearch] = useState(
    draft.current?.reporterSearch || '',
  );

  const [showReporterDropdown, setShowReporterDropdown] =
    useState(false);

  const [loadingUsers, setLoadingUsers] = useState(false);


  const [showExitConfirm, setShowExitConfirm] = useState(false);

    // ── Предзаполнение при копировании заявки ──
  useEffect(() => {
    if (!copyFromId) return;

    let cancelled = false;

    (async () => {
      try {
        const full = await ticketsApi.getById(copyFromId);
        if (cancelled) return;

        setTitle(`${full.title} (копия)`);

        setDescriptionBlocks(
          deserializeToBlocks(full.description ?? ''),
        );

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
            const project = await projectsApi.getById(full.project_id);
            if (cancelled) return;

            setSelectedProject(project);
            setProjectSearch(`${project.key} — ${project.name}`);

            if (project.counterparty_id) {
              try {
                const cp = await counterpartiesApi.getById(
                  project.counterparty_id,
                );
                if (!cancelled) {
                  setSelectedCounterparty(cp);
                  setCounterpartySearch(
                    cp.name || cp.legal_name || '',
                  );
                }
              } catch {
                // noop
              }
            }
          } catch {
            // noop
          }
        } else if (full.counterparty_id) {
          setTicketViewType(
            full.counterparty_id === DIO_COMPANY_ID
              ? 'company'
              : 'counterparty',
          );
          setSelectionType('counterparty');

          try {
            const cp = await counterpartiesApi.getById(
              full.counterparty_id,
            );
            if (!cancelled) {
              setSelectedCounterparty(cp);
              setCounterpartySearch(
                cp.name || cp.legal_name || '',
              );
            }
          } catch {
            // noop
          }
        }

        // Инициатор
        if (
          full.reporter_id &&
          full.reporter_id !== currentUserId &&
          full.counterparty_id
        ) {
          try {
            const response = await usersApi.getCustomers(
              full.counterparty_id,
              1,
              100,
            );
            const found = response.items.find(
              (item) => item.id === full.reporter_id,
            );

            if (found && !cancelled) {
              setSelectedReporter({
                id: found.id,
                username: found.username,
                full_name: found.full_name,
                email: found.email,
                role: found.role,
              });
              setReporterSearch(
                found.full_name ||
                  found.username ||
                  found.email,
              );
            }
          } catch {
            // noop
          }
        }
      } catch (error) {
        console.error(
          'Не удалось загрузить заявку для копирования:',
          error,
        );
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

  const [aiSuggestedTags, setAiSuggestedTags] =
    useState<TicketTag[]>([]);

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

  const [showCustomTagInput, setShowCustomTagInput] =
    useState(false);

  const [submitting, setSubmitting] = useState(false);

  const counterpartyDropdownRef = useRef<HTMLDivElement>(null);
  const projectDropdownRef = useRef<HTMLDivElement>(null);
  const reporterDropdownRef = useRef<HTMLDivElement>(null);

  const isCustomer =
    user?.roles?.some(
      (role) => role === 'customer' || role === 'customer_admin',
    ) ?? false;

  const canSelectCounterparty =
    (!isCustomer &&
      user?.roles?.some((role) =>
        CAN_SELECT_COUNTERPARTY_ROLES.includes(role),
      )) ??
    false;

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
      (block.type === 'text' && block.value.trim().length > 0) ||
      (block.type === 'image' && block.localFile),
  );

  // =============================================================================
  // Reporter
  // =============================================================================

  const currentUserAsReporter: SimpleUser | null = currentUserId
    ? {
      id: currentUserId,
      username: user?.username || '',
      full_name: user?.full_name || null,
      email: user?.email || '',
      role: user?.role,
    }
    : null;

  const actualReporter = selectedReporter || currentUserAsReporter;

  // =============================================================================
  // User switch
  // =============================================================================

  const prevUserIdRef = useRef<string | undefined>(currentUserId);

  useEffect(() => {
    if (
      prevUserIdRef.current !== undefined &&
      prevUserIdRef.current !== currentUserId
    ) {
      clearDraft(getDraftKey(prevUserIdRef.current));

      draft.current = null;

      setHasDraft(false);
      setStep(1);
      setTitle('');

      setDescriptionBlocks([
        {
          id: 'init',
          type: 'text',
          value: '',
        },
      ]);

      setPriority('medium');
      setType('Инцидент');

      setWorkType('');
setWorkTypeOptions([]);
setLoadingWorkTypes(false);
      setTags([]);
      setGeneralFiles([]);

      setSelectionType(null);
      setSelectedCounterparty(null);
      setSelectedProject(null);
      setSelectedReporter(null);

      setCounterpartySearch('');
      setProjectSearch('');
      setReporterSearch('');

      setAiSuggestion(null);
      setAiSuggestedTags([]);
      setAiTimedOut(false);

      aiDoneRef.current = false;
    }

    prevUserIdRef.current = currentUserId;
  }, [currentUserId]);

  // =============================================================================
  // Draft autosave
  // =============================================================================

  const draftSaveTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (draftSaveTimerRef.current) {
      clearTimeout(draftSaveTimerRef.current);
    }

    draftSaveTimerRef.current = setTimeout(() => {
      if (!currentUserId) return;

      saveDraft(
        {
          step,
          title,
          descriptionBlocks,
          priority,
          type,
          tags,
          selectionType,

          ticketViewType,

          selectedCounterpartyId: selectedCounterparty?.id || null,

          selectedCounterpartyName: selectedCounterparty
            ? selectedCounterparty.name ||
            selectedCounterparty.legal_name ||
            ''
            : null,

          selectedProjectId: selectedProject?.id || null,

          selectedProjectName: selectedProject
            ? `${selectedProject.key} - ${selectedProject.name}`
            : null,

          selectedReporterId: selectedReporter?.id || null,

          selectedReporterName: selectedReporter
            ? selectedReporter.full_name || selectedReporter.username
            : null,

          counterpartySearch,
          projectSearch,
          reporterSearch,

          savedAt: Date.now(),
          userId: currentUserId,
        },
        draftKey,
      );

      setHasDraft(true);
    }, 500);

    return () => {
      if (draftSaveTimerRef.current) {
        clearTimeout(draftSaveTimerRef.current);
      }
    };
  }, [
    step,
    title,
    descriptionBlocks,
    priority,
    type,
    tags,
    ticketViewType,
    selectionType,
    selectedCounterparty,
    selectedProject,
    selectedReporter,
    counterpartySearch,
    projectSearch,
    reporterSearch,
    draftKey,
    currentUserId,
  ]);

  // =============================================================================
  // Restore draft
  // =============================================================================

  useEffect(() => {
    if (!draft.current || !canSelectCounterparty) return;

    const data = draft.current;

    const restore = async () => {
      if (
        data.selectionType === 'counterparty' &&
        data.selectedCounterpartyId
      ) {
        try {
          const cp = await counterpartiesApi.getById(
            data.selectedCounterpartyId,
          );

          setSelectedCounterparty(cp);

          setCounterpartySearch(
            cp.name || cp.legal_name || '',
          );
        } catch {
          // noop
        }
      }

      if (
        data.selectionType === 'project' &&
        data.selectedProjectId
      ) {
        try {
          const response = await projectsApi.getAll(1, 100);

          setProjects(response.items);

          const found = response.items.find(
            (project) => project.id === data.selectedProjectId,
          );

          if (found) {
            setSelectedProject(found);
            setProjectSearch(`${found.key} - ${found.name}`);

            if (found.counterparty_id) {
              try {
                const cp = await counterpartiesApi.getById(
                  found.counterparty_id,
                );

                setSelectedCounterparty(cp);

                setCounterpartySearch(
                  cp.name || cp.legal_name || '',
                );
              } catch {
                // noop
              }
            }
          }
        } catch {
          // noop
        }
      }

      if (data.selectedReporterId) {
        setReporterSearch(data.selectedReporterName || '');
      }

      draft.current = null;
    };

    restore();
  }, [canSelectCounterparty]);

  // =============================================================================
  // Outside click
  // =============================================================================

  useEffect(() => {
    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        counterpartyDropdownRef.current &&
        !counterpartyDropdownRef.current.contains(target)
      ) {
        setShowCounterpartyDropdown(false);
      }

      if (
        projectDropdownRef.current &&
        !projectDropdownRef.current.contains(target)
      ) {
        setShowProjectDropdown(false);
      }

      if (
        reporterDropdownRef.current &&
        !reporterDropdownRef.current.contains(target)
      ) {
        setShowReporterDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);

    return () =>
      document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  // =============================================================================
  // Scroll
  // =============================================================================

  useEffect(() => {
    pageRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, [step]);

  // =============================================================================
  // Initial loaders
  // =============================================================================

  useEffect(() => {
    if (isCustomer && user?.counterparty_id) {
      loadCustomerCounterparty();
    }
  }, [isCustomer, user?.counterparty_id]);

    // Подхватываем counterparty_id из URL (работает и для customer)
  useEffect(() => {
    if (!preselectedCounterpartyId) return;
    if (selectedCounterparty) return;

    let cancelled = false;

    (async () => {
      try {
        const cp = await counterpartiesApi.getById(preselectedCounterpartyId);
        if (cancelled) return;

        setSelectionType('counterparty');
        setSelectedCounterparty(cp);
        setCounterpartySearch(cpName(cp));

        setTicketViewType(
          cp.id === DIO_COMPANY_ID ? 'company' : 'counterparty',
        );
      } catch {
        // noop
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [preselectedCounterpartyId]);

  useEffect(() => {
    if (canSelectCounterparty) {
      loadCounterparties();
    }
  }, [canSelectCounterparty]);

  useEffect(() => {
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

    if (selectionType === 'project' && ticketViewType === 'company') {
      loadProjects(DIO_COMPANY_ID);
      return;
    }

    setProjects([]);
  }, [ticketViewType, selectedCounterparty?.id, selectionType]);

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
        const project = await projectsApi.getById(selectedProject.id);

        if (cancelled) return;

        const sorted = [...(project.stages ?? [])].sort(
          (a, b) => a.execution_order - b.execution_order,
        );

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
    if (!preselectedStageId || !projectStages.length) return;
    const found = projectStages.find((s) => s.id === preselectedStageId);
    if (found) setSelectedStage(found);
  }, [preselectedStageId, projectStages.length]);

  
    useEffect(() => {
    if (!copyFromId) return;
    if (!selectedProject || projectStages.length === 0) return;

    let cancelled = false;

    ticketsApi
      .getById(copyFromId)
      .then((full) => {
        if (cancelled) return;
        if (!full.stage_id) return;

        const found = projectStages.find(
          (stage) => stage.id === full.stage_id,
        );

        if (found) setSelectedStage(found);
      })
      .catch(() => {
        // noop
      });

    return () => {
      cancelled = true;
    };
  }, [copyFromId, selectedProject?.id, projectStages.length]);

  useEffect(() => {
    const cpId =
      selectedCounterparty?.id || selectedProject?.counterparty_id;

    if (cpId) {
      loadUsers(cpId);
      return;
    }

    setUsers([]);
    setSelectedReporter(null);
    setReporterSearch('');
  }, [
    selectedCounterparty?.id,
    selectedProject?.counterparty_id,
  ]);

  useEffect(() => {
  setWorkType('');
  setWorkTypeOptions([]);

  if (!workTypeCounterpartyId) {
    setLoadingWorkTypes(false);
    return;
  }

  let cancelled = false;
  setLoadingWorkTypes(true);

  contractsApi
    .list({
      counterparty_id: workTypeCounterpartyId,
      page: 1,
      size: 100,
    })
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

      setWorkTypeOptions(
        Array.from(types).sort((a, b) => a.localeCompare(b, 'ru')),
      );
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
  // URL project
  // =============================================================================

  useEffect(() => {
    if (!preselectedProjectId) return;
    const run = async () => {
      setSelectionType('project');
      setLoadingProjects(true);

      try {
        const response = await projectsApi.getAll(1, 100);
        const items = response.items;

        setProjects(items);

        const found = items.find(
          (project) => project.id === preselectedProjectId,
        );

        if (!found) return;

        setSelectedProject(found);
        setProjectSearch(`${found.key} - ${found.name}`);

        if (found.counterparty_id) {
          try {
            const cp = await counterpartiesApi.getById(
              found.counterparty_id,
            );

            setSelectedCounterparty(cp);

            setCounterpartySearch(
              cp.name || cp.legal_name || '',
            );
          } catch {
            // noop
          }
        }
      } catch (error) {
        console.error('Failed to auto-select project:', error);
      } finally {
        setLoadingProjects(false);
      }
    };

    run();
  }, [preselectedProjectId, canSelectCounterparty]);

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

        if (result.suggested_priority) {
          setPriority(result.suggested_priority);
        }

        /*
         * Не затираем пользовательские теги ответом AI.
         * Просто сохраняем AI suggestions отдельно.
         */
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
      const cp = await counterpartiesApi.getById(
        user.counterparty_id,
      );

      setCustomerCounterparty(cp);
    } catch {
      // noop
    }
  }

  async function loadCounterparties() {
  setLoadingCounterparties(true);

  try {
    const itemsById = new Map<string, Counterparty>();
    let currentPage = 1;
    let totalPages = 1;

    while (currentPage <= totalPages) {
      const response = await counterpartiesApi.getAll(currentPage, 100);

      totalPages = response.total_pages || 1;

      (response.items ?? []).forEach((cp) => {
        itemsById.set(cp.id, cp);
      });

      currentPage += 1;
    }

    const items = Array.from(itemsById.values());
    setCounterparties(items);

    if (preselectedCounterpartyId && !selectedCounterparty) {
      const found = items.find(
        (cp) => cp.id === preselectedCounterpartyId,
      );

      if (found) {
        setSelectionType('counterparty');
        setSelectedCounterparty(found);
        setCounterpartySearch(cpName(found));
      }
    }
  } catch (error) {
    console.error('Не удалось загрузить контрагентов:', error);
    setCounterparties([]);
  } finally {
    setLoadingCounterparties(false);
  }
}

  async function loadProjects(cpId: string) {
    setLoadingProjects(true);

    try {
      const response = await projectsApi.getByCounterparty(
        cpId,
        1,
        50,
      );

      setProjects(response.items);
    } catch {
      // noop
    } finally {
      setLoadingProjects(false);
    }
  }

  async function loadProjectsForAll(): Promise<Project[]> {
    setLoadingProjects(true);

    try {
      const response = await projectsApi.getAll(1, 100);

      setProjects(response.items);

      return response.items;
    } catch {
      return [];
    } finally {
      setLoadingProjects(false);
    }
  }

  async function loadUsers(cpId: string) {
    setLoadingUsers(true);

    try {
      const response = await usersApi.getCustomers(cpId, 1, 100);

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

          return (
            customer.email.toLowerCase() !== user.email.toLowerCase()
          );
        });

      setUsers(items);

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
      setLoadingUsers(false);
    }
  }

  // =============================================================================
  // Names
  // =============================================================================

  const cpName = (cp: Counterparty) =>
    cp.name || cp.legal_name || cp.inn || 'Без названия';

  const prjName = (project: Project) =>
    `${project.key} — ${project.name}`;

  const uName = (item: SimpleUser) =>
    item.full_name || item.username || item.email;

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  // =============================================================================
  // Selection
  // =============================================================================

  const handleSelectionTypeChange = (next: SelectionType) => {
    setSelectionType(next);

    setSelectedCounterparty(null);
    setSelectedProject(null);
    setSelectedReporter(null);

    setSelectedStage(null);
    setProjectStages([]);

    setCounterpartySearch('');
    setProjectSearch('');
    setReporterSearch('');

    setProjects([]);
    setUsers([]);

    setValidationErrors((current) =>
      current.filter(
        (error) =>
          error !== 'Выберите контрагента' &&
          error !== 'Выберите проект',
      ),
    );
  };

  const selectCounterparty = (cp: Counterparty) => {
    setSelectedCounterparty(cp);
    setCounterpartySearch(cpName(cp));

    setShowCounterpartyDropdown(false);

    setValidationErrors((current) =>
      current.filter((error) => error !== 'Выберите контрагента'),
    );
  };

  const selectProject = async (project: Project) => {
    setSelectedProject(project);
    setSelectedStage(null); // ← сброс этапа при смене проекта
    setProjectSearch(prjName(project));

    setShowProjectDropdown(false);

    setValidationErrors((current) =>
      current.filter((error) => error !== 'Выберите проект'),
    );

    if (project.counterparty_id) {
      try {
        const cp = await counterpartiesApi.getById(
          project.counterparty_id,
        );

        setSelectedCounterparty(cp);
        setCounterpartySearch(cpName(cp));
      } catch {
        // noop
      }
    }
  };

  // =============================================================================
  // Tags
  // =============================================================================

  const toggleTag = (tag: TicketTag) => {
    setTags((current) => {
      const exists = current.some(
        (item) =>
          item.name.toLowerCase() === tag.name.toLowerCase(),
      );

      if (exists) {
        return current.filter(
          (item) =>
            item.name.toLowerCase() !== tag.name.toLowerCase(),
        );
      }

      return [...current, tag];
    });
  };

  const removeTag = (name: string) => {
    setTags((current) =>
      current.filter(
        (tag) =>
          tag.name.toLowerCase() !== name.toLowerCase(),
      ),
    );
  };

  const addCustomTag = () => {
    const name = newTagInput.trim();

    if (!name) return;

    if (
      tags.some(
        (tag) => tag.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setNewTagInput('');
      return;
    }

    setTags((current) => [
      ...current,
      {
        name,
        color: '#94a3b8',
      },
    ]);

    setNewTagInput('');
    setShowCustomTagInput(false);
  };

  // =============================================================================
  // Validation
  // =============================================================================

  const validateStep1 = () => {
    const errors: string[] = [];

    if (!title.trim()) {
      errors.push('Укажите тему заявки');
    }

    if (!hasDescription) {
      errors.push('Добавьте описание заявки');
    }

    if (canSelectCounterparty) {
      if (ticketViewType === null) {
        errors.push('Выберите вид заявки');
      }

      if (ticketViewType === 'counterparty' && !selectedCounterparty) {
        errors.push('Выберите контрагента');
      }

      if (ticketViewType !== null && selectionType === null) {
        errors.push('Выберите привязку заявки');
      }

      if (selectionType === 'project' && !selectedProject) {
        errors.push('Выберите проект');
      }
    }

    if (!actualReporter?.id) {
      errors.push('Укажите инициатора');
    }

    setValidationErrors(errors);

    return errors.length === 0;
  };

  const goToNextStep = () => {
    if (step === 1 && !validateStep1()) return;

    setValidationErrors([]);

    setStep((current) => Math.min(3, current + 1));
  };

  const goToPreviousStep = () => {
    setValidationErrors([]);

    setStep((current) => Math.max(1, current - 1));
  };

  useEffect(() => {
    setValidationErrors((current) =>
      current.filter((error) => {
        if (error === 'Укажите тему заявки' && title.trim()) return false;
        if (error === 'Добавьте описание заявки' && hasDescription) return false;
        if (error === 'Выберите вид заявки' && ticketViewType !== null) return false;
        if (error === 'Выберите контрагента' && selectedCounterparty) return false;
        if (error === 'Выберите привязку заявки' && selectionType !== null) return false;
        if (error === 'Выберите проект' && selectedProject) return false;
        if (error === 'Укажите инициатора' && actualReporter?.id) return false;
        return true;
      }),
    );
  }, [
    title,
    descriptionBlocks,
    ticketViewType,
    selectedCounterparty,
    selectionType,
    selectedProject,
    actualReporter?.id,
  ]);

  // =============================================================================
  // Files
  // =============================================================================

  const appendFiles = (files: File[]) => {
    const available = Math.max(
      0,
      MAX_FILES - generalFiles.length,
    );

    const accepted = files
      .filter((file) => file.size <= MAX_FILE_SIZE)
      .slice(0, available);

    const mapped: GeneralFile[] = accepted.map((file) => ({
      id: `${file.name}_${Date.now()}_${Math.random()}`,

      file,

      preview: file.type.startsWith('image/')
        ? URL.createObjectURL(file)
        : undefined,

      status: 'pending',
    }));

    setGeneralFiles((current) => [...current, ...mapped]);
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleGeneralFileSelect = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    appendFiles(Array.from(event.target.files || []));

    event.target.value = '';
  };

  const handleGeneralDrop = (
    event: React.DragEvent<HTMLDivElement>,
  ) => {
    event.preventDefault();

    setIsDraggingFiles(false);

    appendFiles(Array.from(event.dataTransfer.files));
  };

  const removeGeneralFile = (id: string) => {
    const found = generalFiles.find((file) => file.id === id);

    if (found?.preview) {
      URL.revokeObjectURL(found.preview);
    }

    setGeneralFiles((current) =>
      current.filter((file) => file.id !== id),
    );
  };

  // =============================================================================
  // Clear draft
  // =============================================================================

  const handleClearDraft = () => {
    clearDraft(draftKey);

    setHasDraft(false);
    setStep(1);
    setTitle('');

    setDescriptionBlocks([
      {
        id: 'init',
        type: 'text',
        value: '',
      },
    ]);

    setPriority('medium');
    setType('Инцидент');
    setTags([]);

    setWorkType('');
setWorkTypeOptions([]);
setLoadingWorkTypes(false);
    setGeneralFiles([]);

    setSelectionType(null);

    setSelectedCounterparty(null);
    setSelectedProject(null);
    setSelectedReporter(null);
    setSelectedStage(null);
    setProjectStages([]);

    setCounterpartySearch('');
    setProjectSearch('');
    setReporterSearch('');

    setAiSuggestion(null);
    setAiSuggestedTags([]);
    setAiTimedOut(false);

    aiDoneRef.current = false;
  };

  // =============================================================================
  // Submit
  // =============================================================================

  const handleSubmit = async () => {
    if (submitting) return;

    setSubmitting(true);

    try {
      const textOnlyDescription = descriptionBlocks
        .filter(
          (
            block,
          ): block is Extract<
            DescriptionBlock,
            { type: 'text' }
          > => block.type === 'text',
        )
        .map((block) => block.value.trim())
        .filter(Boolean)
        .join('\n\n');

      const data: any = {
        title: title.trim(),

        description:
          textOnlyDescription || '(описание с изображениями)',

        priority,
        type,

        tags: tags.map((tag) => ({
          name: tag.name,
          color: tag.color || '#64748b',
        })),

        reporter_id: actualReporter?.id,
      };

      if (selectedProject) {
  // Если выбран проект — counterparty_id НЕ шлём, backend возьмёт его из проекта
  data.project_id = selectedProject.id;

  if (selectedStage) {
    data.stage_id = selectedStage.id;
  }
} else if (ticketViewType === 'company') {
  // Компания без проекта → просто counterparty
  data.counterparty_id = DIO_COMPANY_ID;
} else if (isCustomer && customerCounterparty) {
  data.counterparty_id = customerCounterparty.id;
} else if (selectedCounterparty) {
  data.counterparty_id = selectedCounterparty.id;
}

      const ticket = await ticketsApi.create(data);

      const normalizedWorkType = workType.trim();

if (normalizedWorkType) {
  data.work_type = normalizedWorkType;
}

      const imageBlocks = descriptionBlocks.filter(
        (
          block,
        ): block is Extract<
          DescriptionBlock,
          { type: 'image' }
        > =>
          block.type === 'image' &&
          Boolean(block.localFile),
      );

      const uploadMap: Record<string, string> = {};

      for (const block of imageBlocks) {
        try {
          const attachment =
            await attachmentsApi.uploadAttachment(
              block.localFile!,
              'ticket',
              ticket.id,
            );

          uploadMap[block.id] = attachment.id;
        } catch (error) {
          console.error(
            'Image upload failed:',
            block.id,
            error,
          );
        }
      }

      if (imageBlocks.length > 0) {
        let finalDescription = serializeBlocks(descriptionBlocks);

        for (const [blockId, attachmentId] of Object.entries(
          uploadMap,
        )) {
          finalDescription = finalDescription.replaceAll(
            `![image](local:${blockId})`,
            `![image](media://${attachmentId})`,
          );
        }

        finalDescription = finalDescription.replace(
          /!\[image\]\(local:[a-f0-9-]+\)\n*/gi,
          '',
        );

        await ticketsApi.update(ticket.id, {
          description: finalDescription,
        });
      }

      for (const file of generalFiles.filter(
        (item) => item.status === 'pending',
      )) {
        try {
          await attachmentsApi.uploadAttachment(
            file.file,
            'ticket',
            ticket.id,
          );
        } catch (error) {
          console.error(
            'File upload failed:',
            file.file.name,
            error,
          );
        }
      }

      clearDraft(draftKey);
      setHasDraft(false);

      navigate('/tickets');
    } catch (error: any) {
      console.error(
        'Submit failed:',
        error?.response?.data || error,
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =============================================================================
  // Derived
  // =============================================================================

  const filteredProjects = projects.filter((project) => {
    if (!projectSearch || selectedProject) return true;

    const query = projectSearch.toLowerCase();

    return (
      project.name.toLowerCase().includes(query) ||
      project.key.toLowerCase().includes(query)
    );
  });

  const filteredUsers = users.filter((item) => {
    if (item.id === currentUserId) return false;

    if (
      user?.email &&
      item.email &&
      item.email.toLowerCase() === user.email.toLowerCase()
    ) {
      return false;
    }

    if (!reporterSearch || selectedReporter) return true;

    const query = reporterSearch.toLowerCase();

    return (
      item.full_name?.toLowerCase().includes(query) ||
      item.username?.toLowerCase().includes(query) ||
      item.email.toLowerCase().includes(query)
    );
  });

  /*
   * Не показываем AI-теги, которые:
   * - совпадают с типами заявки;
   * - уже выбраны;
   * - совпадают с нашими preset-тегами (они и так ниже).
   */
  const typeNames = new Set(
    TICKET_TYPES.map((item) => item.value.toLowerCase()),
  );

  const cleanAiTags = aiSuggestedTags.filter((tag) => {
    const name = tag.name.trim().toLowerCase();

    if (!name) return false;

    if (typeNames.has(name)) return false;

    if (
      tags.some(
        (current) =>
          current.name.toLowerCase() === name,
      )
    ) {
      return false;
    }

    if (
      PRESET_TAGS.some(
        (preset) =>
          preset.name.toLowerCase() === name,
      )
    ) {
      return false;
    }

    return true;
  });

  const currentPriority = PRIORITIES.find(
    (item) => item.value === priority,
  );

  const currentType = TICKET_TYPES.find(
    (item) => item.value === type,
  );

  const nextButtonDisabled =
    step === 1 &&
    (!title.trim() ||
      !hasDescription ||
      !actualReporter?.id ||
      // для не-клиента требуем выбранный вид
      (canSelectCounterparty && ticketViewType === null) ||
      // если вид «контрагент» — нужен контрагент
      (ticketViewType === 'counterparty' && !selectedCounterparty) ||
      // привязка обязательна
      (ticketViewType !== null && selectionType === null) ||
      // если привязка «по проекту» — нужен проект
      (selectionType === 'project' && !selectedProject));

  const backButtonLabel =
    step === 2 ? 'К описанию' : 'К классификации';

  // =============================================================================
  // Render
  // =============================================================================

  return (
    <div
      ref={pageRef}
      className="mx-auto max-w-6xl px-4 pb-14 sm:px-6"
    >
      {/* Header */}

      <header className="mb-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate('/tickets')}
              className="mb-5 inline-flex items-center gap-2 text-base font-medium
                   text-[var(--text-primary)]/60 transition-colors hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-5 w-5" />
              К заявкам
            </button>

            <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Новая заявка
            </h1>
            <p className="mt-1.5 text-base text-[var(--text-primary)]/50">
              Заполните информацию о заявке
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            aria-label="Закрыть"
            className="rounded-xl p-2.5 text-[var(--text-primary)]/45
                 transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)]"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </header>

      {/* Stepper */}

      <div
        className="
          mb-6 grid grid-cols-3 overflow-hidden
          rounded-xl border border-[var(--border-color)]
          bg-[var(--hover-1)]
        "
      >
        {[
          { num: 1, label: 'Описание' },
          { num: 2, label: 'Классификация' },
          { num: 3, label: 'Проверка' },
        ].map((item) => {
          const active = step === item.num;
          const done = step > item.num;

          return (
            <button
              key={item.num}
              type="button"
              disabled={item.num > step}
              onClick={() => {
                if (item.num < step) {
                  setStep(item.num);
                }
              }}
              className={`
                relative flex items-center justify-center gap-3
                px-3 py-4 text-base font-medium transition
                ${active
                  ? 'bg-[var(--hover-2)] text-[var(--text-primary)]'
                  : done
                    ? 'text-[var(--text-primary)]/70 hover:bg-[var(--hover-2)]'
                    : 'cursor-default text-[var(--text-primary)]/35'
                }
              `}
            >
              <span
                className={`
                  flex h-8 w-8 shrink-0 items-center justify-center
                  rounded-full text-sm font-semibold
                  ${active
                    ? 'bg-[var(--accent)] text-white'
                    : done
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-[var(--hover-2)]'
                  }
                `}
              >
                {done ? <Check className="h-4 w-4" /> : item.num}
              </span>

              <span className="hidden sm:block">{item.label}</span>

              {active && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--accent)]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Draft notice */}

      {hasDraft && step === 1 && title && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 px-4 py-3">
          <Clock className="h-5 w-5 shrink-0 text-blue-400" />

          <span className="text-base text-[var(--text-primary)]/65">
            Восстановлен сохранённый черновик
          </span>
        </div>
      )}

      {/* Main */}

      <main
        className="
          overflow-visible rounded-2xl
          border border-[var(--border-color)]
          bg-[var(--bg-secondary)]
        "
      >
        <div className="p-5 sm:p-7 md:p-8">
          {/* ================================================================= */}
          {/* STEP 1 */}
          {/* ================================================================= */}

          {step === 1 && (
            <div className="space-y-8">
              {/* Validation */}

              {validationErrors.length > 0 && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />

                    <div>
                      <p className="font-medium text-red-300">
                        Проверьте заполнение формы
                      </p>

                      <div className="mt-1.5 space-y-1">
                        {validationErrors.map((error) => (
                          <p
                            key={error}
                            className="text-sm text-red-300/80"
                          >
                            {error}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Binding */}

              {canSelectCounterparty && (
                <>
                  {/* ═══ Вид заявки ═══ */}
                  <section>
                    <div className="mb-4">
                      <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                        Вид заявки
                      </h2>
                      <p className="mt-1 text-base text-[var(--text-primary)]/50">
                        Кому относится заявка?
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {/* Заявка контрагента */}
                      <button
                        type="button"
                        onClick={() => {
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
                        type="button"
                        onClick={() => {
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
                    <section>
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
                              if (selectedCounterparty) setSelectedCounterparty(null);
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
                    <section>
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
                    <section>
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

                      <div className="grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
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
                        <div className="mt-5">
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
                            <button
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
                    <section>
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
              )}

              {/* Customer */}

              {isCustomer && customerCounterparty && (
                <section>
                  <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
                    Контрагент
                  </label>

                  <div className="flex items-center gap-3 text-base text-[var(--text-primary)]">
                    <Building2 className="h-5 w-5 text-blue-400" />

                    <span>{cpName(customerCounterparty)}</span>

                    {customerCounterparty.inn && (
                      <span className="text-[var(--text-primary)]/45">
                        · ИНН {customerCounterparty.inn}
                      </span>
                    )}
                  </div>
                </section>
              )}

{workTypeCounterpartyId && (
  <section>
    <label className="mb-2 block text-base font-medium text-[var(--text-primary)]">
      Вид работ
    </label>

    <div className="relative">
      <button
        type="button"
        disabled={loadingWorkTypes || workTypeOptions.length === 0}
        aria-expanded={showWorkTypeDropdown}
        onClick={() => setShowWorkTypeDropdown((open) => !open)}
        className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] px-4 py-3 text-left text-base text-[var(--text-primary)] transition-colors hover:bg-[var(--hover-2)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            workType ? '' : 'text-[var(--text-primary)]/45'
          }`}
        >
          {loadingWorkTypes
            ? 'Загружаем виды работ…'
            : workType ||
              (workTypeOptions.length > 0
                ? '— выберите вид работ —'
                : 'Нет доступных видов работ')}
        </span>

        <svg
          aria-hidden="true"
          className="ml-3 h-4 w-4 shrink-0 text-[var(--text-primary)]/45"
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            d="m6 9 6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {showWorkTypeDropdown &&
        !loadingWorkTypes &&
        workTypeOptions.length > 0 && (
          <Dropdown>
            {workTypeOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setWorkType(option);
                  setShowWorkTypeDropdown(false);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--hover-2)]"
              >
                <span className="min-w-0 truncate text-base text-[var(--text-primary)]">
                  {option}
                </span>

                {workType === option && (
                  <Check className="h-5 w-5 shrink-0 text-emerald-400" />
                )}
              </button>
            ))}
          </Dropdown>
        )}
    </div>

    {!loadingWorkTypes && workTypeOptions.length === 0 && (
      <p className="mt-1 text-sm text-[var(--text-primary)]/45">
        В подписанных договорах контрагента не найдены виды работ.
      </p>
    )}
  </section>
)}

              <div className="border-t border-[var(--border-color)]" />

              {/* Title */}

              <section>
                <SpellCheckField
                  value={title}
                  onChange={setTitle}
                  label="Тема заявки *"
                >
                  <input
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Кратко опишите проблему или задачу"
                    className={`
                      input-field w-full py-3.5 text-lg
                      ${validationErrors.includes(
                      'Укажите тему заявки',
                    )
                        ? 'border-red-500'
                        : ''
                      }
                    `}
                  />
                </SpellCheckField>
              </section>

              {/* Description */}

              <section>
                <label className="mb-3 block text-lg font-semibold text-[var(--text-primary)]">
                  Описание
                  <span className="ml-1 text-red-400">*</span>
                </label>

                <div
                  className={
                    validationErrors.includes(
                      'Добавьте описание заявки',
                    )
                      ? 'rounded-2xl ring-1 ring-red-500/50'
                      : ''
                  }
                >
                  <TicketEditor
                    blocks={descriptionBlocks}
                    onChange={setDescriptionBlocks}
                  />
                </div>
              </section>

              {/* Files */}

              <section>
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <label className="text-lg font-semibold text-[var(--text-primary)]">
                    Файлы
                  </label>

                  <span className="text-sm text-[var(--text-primary)]/45">
                    До 10 файлов · 25 МБ
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleGeneralFileSelect}
                />

                <div
                  role="button"
                  tabIndex={0}
                  onClick={openFilePicker}
                  onKeyDown={(event) => {
                    if (
                      event.key === 'Enter' ||
                      event.key === ' '
                    ) {
                      event.preventDefault();
                      openFilePicker();
                    }
                  }}
                  onDragEnter={(event) => {
                    event.preventDefault();
                    setIsDraggingFiles(true);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();

                    event.dataTransfer.dropEffect = 'copy';

                    setIsDraggingFiles(true);
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault();

                    const related = event.relatedTarget as Node | null;

                    if (
                      related &&
                      event.currentTarget.contains(related)
                    ) {
                      return;
                    }

                    setIsDraggingFiles(false);
                  }}
                  onDrop={handleGeneralDrop}
                  className={`
                    group flex min-h-[130px] cursor-pointer
                    items-center justify-center
                    rounded-2xl border-2 border-dashed
                    px-6 py-6 outline-none transition
                    ${isDraggingFiles
                      ? 'border-amber-400 bg-amber-500/10'
                      : 'border-[var(--border-color)] bg-[var(--hover-1)]/35 hover:border-amber-500/40 hover:bg-amber-500/[0.04]'
                    }
                  `}
                >
                  <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
                    <div
                      className={`
                        flex h-14 w-14 shrink-0
                        items-center justify-center rounded-xl
                        transition
                        ${isDraggingFiles
                          ? 'bg-amber-500/20'
                          : 'bg-[var(--hover-2)] group-hover:bg-amber-500/10'
                        }
                      `}
                    >
                      <Upload
                        className={`
                          h-7 w-7 transition
                          ${isDraggingFiles
                            ? 'text-amber-400'
                            : 'text-[var(--text-primary)]/50 group-hover:text-amber-400'
                          }
                        `}
                      />
                    </div>

                    <div>
                      <p
                        className={`
                          text-base font-semibold
                          ${isDraggingFiles
                            ? 'text-amber-300'
                            : 'text-[var(--text-primary)]'
                          }
                        `}
                      >
                        {isDraggingFiles
                          ? 'Отпустите файлы здесь'
                          : 'Нажмите или перетащите файлы сюда'}
                      </p>

                      <p className="mt-1 text-sm text-[var(--text-primary)]/45">
                        Нажать можно в любом месте этой области
                      </p>
                    </div>
                  </div>
                </div>

                {generalFiles.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {generalFiles.map((item) => (
                      <div
                        key={item.id}
                        className="
                          flex items-center gap-3
                          rounded-xl bg-[var(--hover-1)]
                          px-3 py-3
                        "
                      >
                        {item.preview ? (
                          <img
                            src={item.preview}
                            alt=""
                            className="h-11 w-11 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--hover-2)]">
                            <File className="h-5 w-5 text-[var(--text-primary)]/45" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base text-[var(--text-primary)]">
                            {item.file.name}
                          </p>

                          <p className="text-sm text-[var(--text-primary)]/40">
                            {formatFileSize(item.file.size)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            removeGeneralFile(item.id);
                          }}
                          className="
                            rounded-lg p-2
                            text-[var(--text-primary)]/40
                            transition
                            hover:bg-red-500/10 hover:text-red-400
                          "
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ================================================================= */}
          {/* STEP 2 */}
          {/* ================================================================= */}

          {step === 2 && (
            <div>
              <div className="mb-7">
                <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
                  Классификация
                </h2>

                <p className="mt-1 text-base text-[var(--text-primary)]/50">
                  Укажите тип, приоритет и теги заявки
                </p>
              </div>

              {/* AI */}

              {aiLoading && !aiTimedOut && (
                <div className="mb-7 flex items-center gap-4 rounded-xl border border-amber-500/25 bg-amber-500/10 px-5 py-4">
                  <Loader2 className="h-6 w-6 shrink-0 animate-spin text-amber-400" />

                  <div>
                    <p className="text-base font-semibold text-[var(--text-primary)]">
                      Анализируем заявку
                    </p>

                    <p className="text-sm text-[var(--text-primary)]/55">
                      Подбираем приоритет и теги
                    </p>
                  </div>
                </div>
              )}

              {aiTimedOut && !aiSuggestion && (
                <div className="mb-7 flex items-center gap-4 rounded-xl border border-amber-500/25 bg-amber-500/10 px-5 py-4">
                  <Clock className="h-6 w-6 shrink-0 text-amber-400" />

                  <div>
                    <p className="text-base font-semibold text-[var(--text-primary)]">
                      Не удалось подобрать классификацию
                    </p>

                    <p className="text-sm text-[var(--text-primary)]/55">
                      Выберите параметры вручную
                    </p>
                  </div>
                </div>
              )}

              {aiSuggestion && !aiLoading && (
                <div className="mb-7 flex items-center gap-4 rounded-xl border border-amber-500/25 bg-amber-500/10 px-5 py-4">
                  <Zap className="h-6 w-6 shrink-0 text-amber-400" />

                  <div>
                    <p className="text-base font-semibold text-[var(--text-primary)]">
                      Классификация подобрана
                    </p>

                    <p className="text-sm text-[var(--text-primary)]/55">
                      Проверьте параметры и измените при необходимости
                    </p>
                  </div>
                </div>
              )}

              <div
                className={
                  aiLoading && !aiTimedOut
                    ? 'pointer-events-none opacity-50'
                    : ''
                }
              >
                {/* Type */}

                <section>
                  <label className="block text-lg font-semibold text-[var(--text-primary)]">
                    Тип заявки
                  </label>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {TICKET_TYPES.map((item) => {
                      const selected = type === item.value;
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() =>
                            setType(item.value as TicketType)
                          }
                          className={`
                            flex min-h-[76px] items-center gap-3
                            rounded-xl border px-4 py-3
                            text-left transition
                            ${selected
                              ? 'border-[var(--accent)]/50 bg-[var(--accent)]/10'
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

                {/* Tags */}

                <section className="mt-8 border-t border-[var(--border-color)] pt-7">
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
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* STEP 3 */}
          {/* ================================================================= */}

          {step === 3 && (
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
          )}
        </div>

        {/* Navigation */}

        <footer
          className="
            flex items-center justify-between
            border-t border-[var(--border-color)]
            px-5 py-5 sm:px-7 md:px-8
          "
        >
          {step > 1 ? (
            <button
              type="button"
              onClick={goToPreviousStep}
              className="
                inline-flex items-center gap-2
                rounded-xl border border-[var(--border-color)]
                px-5 py-3
                text-base font-medium
                text-[var(--text-primary)]/70
                transition
                hover:bg-[var(--hover-1)]
                hover:text-[var(--text-primary)]
              "
            >
              <ArrowLeft className="h-5 w-5" />
              {backButtonLabel}
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              disabled={nextButtonDisabled}
              onClick={goToNextStep}
              className="
                ml-auto inline-flex items-center gap-2
                rounded-xl bg-[var(--accent)]
                px-7 py-3
                text-base font-semibold text-white
                transition hover:brightness-110
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              {step === 1 ? 'К классификации' : 'К проверке'}

              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="
                ml-auto inline-flex items-center gap-2
                rounded-xl bg-[var(--accent)]
                px-7 py-3
                text-base font-semibold text-white
                transition hover:brightness-110
                disabled:opacity-50
              "
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Создаём...
                </>
              ) : (
                <>
                  <FileText className="h-5 w-5" />
                  Создать заявку
                </>
              )}
            </button>
          )}
        </footer>
      </main>
      {showExitConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowExitConfirm(false)}
          />

          <div className="relative w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10">
                <AlertTriangle className="h-6 w-6 text-amber-500" />
              </div>

              <h3 className="mb-2 text-lg font-bold text-[var(--text-primary)]">
                Сохранить черновик?
              </h3>

              <p className="text-sm text-[var(--text-primary)]/50">
                У вас есть незаконченная заявка. Сохранить её на будущее?
              </p>
            </div>

            <div className="flex border-t border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => {
                  clearDraft(draftKey);
                  setShowExitConfirm(false);
                  navigate('/tickets');
                }}
                className="flex-1 py-3.5 text-sm font-medium text-[var(--text-primary)]/60
                     hover:bg-[var(--hover-1)] transition-colors"
              >
                Не сохранять
              </button>

              <button
                type="button"
                onClick={() => {
                  // Черновик уже сохраняется автоматически (autosave), просто выходим
                  setShowExitConfirm(false);
                  navigate('/tickets');
                }}
                className="flex flex-1 items-center justify-center gap-2
                     border-l border-[var(--border-color)]
                     py-3.5 text-sm font-semibold
                     text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

