import { directories } from '@/entities/api/directories';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { collectPages } from '@/shared/lib/pagination';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTaskPages } from '@/entities/task/useTaskPages';
import { contractsApi, projectsApi, ticketsApi, counterpartiesApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import type {
  Project,
  ProjectStageResponse,
  Counterparty,
  SimpleUser,
} from '@/entities/types';
import { type TabType, type ProjectMember, type UserDisplay } from './types';
import { getUserName } from '../lib/helpers';
import { PROJECT_STATUS_LABELS, PROJECT_ROLES } from './config';

export function useProjectDetailModel() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const account = useAuthStore((state) => state.user);
  const user = account as (typeof account & { id?: string; roles?: string[] }) | null;
  const { toast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [counterparty, setCounterparty] = useState<Counterparty | null>(null);
  const [loading, setLoading] = useState(true);
  const [params]=useSearchParams();
  const [activeTab, setActiveTab] = useEntryState<TabType>('useProjectDetailModel-tab', params.get('tab')==='analytics'?'analytics':'info');

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [projectUsers, setProjectUsers] = useState<SimpleUser[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const { data: projectTickets = [], isLoading: loadingTickets } = useQuery({
    queryKey: ['tickets', 'project', id],
    enabled: !!id,
    queryFn: async ({ signal }) => (await collectPages((page, size) =>
      ticketsApi.getAll(page, size, { project_ids: [id!] }, signal))).items,
  });

  const showTasks = canViewTasks(account);
  const board=useTaskPages({type:'project',project_id:id??''},{size:100},!!id && showTasks,true);
  const items=board.data?.pages.flatMap(page=>page.columns.flatMap(col=>col.tasks.items))??[];
  const projectTasks=board.data && !board.hasNextPage && !board.isError
    ? [...new Map(items.map(t=>[t.id,t])).values()] : null;

  const [contractsCount, setContractsCount] = useState(0);

  const [stages, setStages] = useState<ProjectStageResponse[]>([]);

  const [showEditProjectModal, setShowEditProjectModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [memberError, setMemberError] = useState(false);
  const ownRoles = members.find(member => member.user_id === user?.id)?.roles ?? [];
  const admin = user?.roles?.includes('admin');
  const customer = user?.roles?.some(r=>r==='customer'||r==='customer_admin');
  const manageMembers = !customer && (admin || ownRoles.some(role => role === 'owner' || role === 'manager'));
  const assignableRoles = PROJECT_ROLES.filter(({value}) => !customer && value !== 'owner' && (
    manageMembers ||
    (ownRoles.includes('contributor') && ['viewer','customer','contributor'].includes(value)) ||
    (ownRoles.includes('customer_manager') && ['customer','customer_manager'].includes(value))
  ));

  const statusMenuRef = useRef<HTMLDivElement>(null);

  const isSupportOrHigher =
    user?.roles?.some((role) => ['admin', 'support_manager', 'support_agent'].includes(role)) ?? false;

  const canEdit = !customer && (isSupportOrHigher || Boolean(user?.id && project?.owner_id === user.id));

  const isActive = project?.status === 'active';

  /* ═══════════════════════════════════════════════════════════
     LOAD PROJECT
  ═══════════════════════════════════════════════════════════ */

  const client = useQueryClient();
  const loadProject = useCallback(
    async (silent = false) => {
      if (!id) return;

      if (!silent) setLoading(true);

      try {
        const data = await client.fetchQuery({
          queryKey: ['projects', 'detail', id], queryFn: () => projectsApi.getById(id),
          staleTime: silent ? 0 : 30_000,
        });

        setProject(data);
        setStages((data as Project & { stages?: ProjectStageResponse[] }).stages ?? []);

        if (data.counterparty_id) {
          const [company, contracts] = await Promise.all([
            client.fetchQuery({
              queryKey: ['counterparties', 'detail', data.counterparty_id],
              queryFn: () => counterpartiesApi.getById(data.counterparty_id!),
            }).catch(() => null),
            client.fetchQuery({
              queryKey: ['contracts', 'project', data.id, data.counterparty_id],
              queryFn: () => contractsApi.list({
                counterparty_id: data.counterparty_id!, project_id: data.id, page: 1, size: 1,
              }),
            }).catch(() => null),
          ]);
          setCounterparty(company);
          setContractsCount(contracts?.total_items ?? 0);
        } else {
          setCounterparty(null);
          setContractsCount(0);
        }
      } catch (error) {
        console.error('Failed to load project:', error);

        toast({
          title: 'Ошибка',
          description: 'Не удалось загрузить проект',
          variant: 'destructive',
        });

        navigate('/projects');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, navigate, toast],
  );

  /* ═══════════════════════════════════════════════════════════
     LOAD MEMBERS
  ═══════════════════════════════════════════════════════════ */

  const loadMembers = useCallback(async () => {
    if (!id) return;

    setLoadingMembers(true);
    setMemberError(false);

    try {
      const memberships = await client.fetchQuery({
        queryKey: ['projects', 'members', id], queryFn: () => projectsApi.getMembers(id),
      });
      let users: SimpleUser[] = [];

      try {
        // Размер страницы API ограничен 100 пользователями.
        const usersResponse = isSupportOrHigher ? await directories.users() : { items: [] };
        users = usersResponse.items ?? [];
        setProjectUsers(users);
      } catch (error) {
        console.error('Failed to load project users:', error);
        setProjectUsers([]);
      }

      const userMap = new Map<string, SimpleUser>();

      users.forEach((item) => {
        userMap.set(item.id, item);
      });

      const result: ProjectMember[] = (memberships ?? []).filter(m => m.is_active !== false).map(member => {
        const roles = member.project_roles;
        return {
          user_id: member.user_id,
          display_name: member.display_name,
          avatar_url: member.avatar_url,
          roles,
          project_role: PROJECT_ROLES.find(role => roles.includes(role.value))?.value ?? 'contributor',
          user: userMap.get(member.user_id) ?? null,
        };
      });
      setMembers(result);
    } catch (error) {
      console.error('Failed to load project members:', error);
      setMembers([]);
      setMemberError(true);
    } finally {
      setLoadingMembers(false);
    }
  }, [id, isSupportOrHigher]);

  /* ═══════════════════════════════════════════════════════════
     LOAD TICKETS
  ═══════════════════════════════════════════════════════════ */

  useEffect(() => {
    void loadProject();
    void loadMembers();
  }, [loadProject, loadMembers]);

  useEffect(() => {
    if (!statusMenuOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (!statusMenuRef.current?.contains(event.target as Node)) {
        setStatusMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setStatusMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [statusMenuOpen]);

  /* ═══════════════════════════════════════════════════════════
     PROJECT ACTIONS
  ═══════════════════════════════════════════════════════════ */

  const handleChangeStatus = async (next: Project['status']) => {
    if (!id || changingStatus) return;

    setStatusMenuOpen(false);
    setChangingStatus(true);

    try {
      await projectsApi.changeStatus(id, next);

      toast({
        title: `Статус: ${PROJECT_STATUS_LABELS[next] ?? next}`,
      });

      await loadProject(true);
    } catch {
      toast({
        title: 'Ошибка',
        description: 'Не удалось изменить статус',
        variant: 'destructive',
      });
    } finally {
      setChangingStatus(false);
    }
  };

  const handleArchive = async () => {
    if (!id) return;

    setArchiving(true);

    try {
      await projectsApi.archive(id);

      toast({ variant: 'success', title: 'Проект архивирован' });

      setShowArchiveModal(false);
      await loadProject(true);
    } catch {
      toast({
        title: 'Ошибка',
        description: 'Не удалось архивировать проект',
        variant: 'destructive',
      });
    } finally {
      setArchiving(false);
    }
  };

  const resolveDisplay = (member: ProjectMember): UserDisplay => {
    if (member.user) {
      return {
        name: getUserName(member.user),
        avatarUrl: member.user.avatar_url,
        email: member.user.email ?? undefined,
        isMe: member.user_id === user?.id,
      };
    }

    if (member.user_id === user?.id) {
      return {
        name: user?.full_name || user?.username || user?.email || 'Вы',
        avatarUrl: user?.avatar_url,
        email: user?.email ?? undefined,
        isMe: true,
      };
    }

    const directoryUser = projectUsers.find((item) => item.id === member.user_id);

    if (directoryUser) {
      return {
        name: getUserName(directoryUser),
        avatarUrl: directoryUser.avatar_url,
        email: directoryUser.email ?? undefined,
        isMe: false,
      };
    }

    return {
      name: member.display_name || 'Участник без имени',
      avatarUrl: member.avatar_url,
      isMe: false,
    };
  };

  const resolveUserById = (userId?: string | null): UserDisplay | null => {
    if (!userId) return null;

    if (userId === user?.id) {
      return {
        name: user?.full_name || user?.username || user?.email || 'Вы',
        avatarUrl: user?.avatar_url,
        email: user?.email ?? undefined,
        isMe: true,
      };
    }

    const directoryUser = projectUsers.find((item) => item.id === userId);

    if (directoryUser) {
      return {
        name: getUserName(directoryUser),
        avatarUrl: directoryUser.avatar_url,
        email: directoryUser.email ?? undefined,
        isMe: false,
      };
    }

    const member = members.find((item) => item.user_id === userId);

    if (member) {
      return resolveDisplay(member);
    }

    return {
      name: `ID: ${userId.slice(0, 8)}`,
      isMe: false,
    };
  };

  const ownerMember = project
    ? (members.find((member) => member.user_id === project.owner_id) ??
      members.find((member) => member.project_role === 'owner'))
    : undefined;

  const ownerDisplay = project
    ? (resolveUserById(project.owner_id) ?? (ownerMember ? resolveDisplay(ownerMember) : null))
    : null;

  const creatorDisplay = project ? resolveUserById(project.created_by) : null;

  const statusClass = (status: string) => {
    const map: Record<string, string> = {
      new: 'status-new',
      pending_approval: 'status-agreement',
      open: 'status-open',
      in_progress: 'status-progress',
      waiting: 'status-waiting',
      resolved: 'status-resolved',
      closed: 'status-closed',
      reopened: 'status-reopened',
      rejected: 'status-rejected',
      cancelled: 'status-closed',
    };

    return map[status] ?? 'status-closed';
  };

  const priorityClass = (priority: string) => {
    const map: Record<string, string> = {
      low: 'priority-low',
      medium: 'priority-medium',
      high: 'priority-high',
      critical: 'priority-critical',
    };

    return map[priority] ?? 'priority-medium';
  };

  return {
    loading,
    project,
    navigate,
    canEdit,
    canCreateTicket: canEdit || Boolean(customer && user?.counterparty_id && project && (
      project.counterparty_id === user.counterparty_id || project.owner_id === user.id ||
      members.some(member => member.user_id === user.id)
    )),
    statusMenuRef,
    setStatusMenuOpen,
    changingStatus,
    statusMenuOpen,
    handleChangeStatus,
    isActive,
    setShowEditProjectModal,
    setShowArchiveModal,
    members,
    projectTickets,
    showTasks, projectTasks, tasksError:board.isError, contractsCount,
    setActiveTab,
    activeTab,
    stages,
    counterparty,
    ownerDisplay,
    creatorDisplay,
    setShowAddModal,
    loadingMembers,
    resolveDisplay,
    toast,
    loadMembers,
    loadingTickets,
    statusClass,
    priorityClass,
    setContractsCount,
    showEditProjectModal,
    loadProject,
    showArchiveModal,
    archiving,
    handleArchive,
    showAddModal,
    assignableRoles, manageMembers, memberError,
  };
}
