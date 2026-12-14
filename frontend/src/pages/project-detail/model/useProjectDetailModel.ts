import { collectPages } from '@/shared/lib/pagination';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { contractsApi, projectsApi, ticketsApi, counterpartiesApi, usersApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import type {
  Project,
  ProjectStageResponse,
  Counterparty,
  TicketListItem,
  SimpleUser,
} from '@/entities/types';
import { type TabType, type ProjectMember, type UserOption, type RoleValue, type UserDisplay } from './types';
import { isUserActive, getUserName } from '../lib/helpers';
import { PROJECT_STATUS_LABELS } from './config';

export function useProjectDetailModel() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const account = useAuthStore((state) => state.user);
  const user = account as (typeof account & { id?: string; roles?: string[] }) | null;
  const { toast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [counterparty, setCounterparty] = useState<Counterparty | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useEntryState<TabType>('useProjectDetailModel-tab', 'info');

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [projectUsers, setProjectUsers] = useState<SimpleUser[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const [projectTickets, setProjectTickets] = useState<TicketListItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [contractsCount, setContractsCount] = useState(0);

  const [stages, setStages] = useState<ProjectStageResponse[]>([]);

  const [showEditProjectModal, setShowEditProjectModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<UserOption[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<Map<string, UserOption>>(new Map());
  const [selectedRoles, setSelectedRoles] = useState<RoleValue[]>(['contributor']);
  const [searchUser, setSearchUser] = useState('');
  const [addingMembers, setAddingMembers] = useState(false);

  const statusMenuRef = useRef<HTMLDivElement>(null);

  const isSupportOrHigher =
    user?.roles?.some((role) => ['admin', 'support_manager', 'support_agent'].includes(role)) ?? false;

  const canEdit = isSupportOrHigher || Boolean(user?.id && project?.owner_id === user.id);

  const isActive = project?.status === 'active';

  /* ═══════════════════════════════════════════════════════════
     LOAD PROJECT
  ═══════════════════════════════════════════════════════════ */

  const loadProject = useCallback(
    async (silent = false) => {
      if (!id) return;

      if (!silent) setLoading(true);

      try {
        const data = await projectsApi.getById(id);

        setProject(data);
        setStages((data as Project & { stages?: ProjectStageResponse[] }).stages ?? []);

        if (data.counterparty_id) {
          const [company, contracts] = await Promise.all([
            counterpartiesApi.getById(data.counterparty_id).catch(() => null),
            contractsApi
              .list({ counterparty_id: data.counterparty_id, project_id: data.id, page: 1, size: 1 })
              .catch(() => null),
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

    try {
      const memberships = await projectsApi.getMembers(id);
      let users: SimpleUser[] = [];

      try {
        // Размер страницы API ограничен 100 пользователями.
        const usersResponse = await usersApi.directory();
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

      const result: ProjectMember[] = (memberships ?? []).map((member: any) => ({
        user_id: member.user_id,
        project_role: member.roles?.[0] || member.project_role || 'contributor',
        user: userMap.get(member.user_id) ?? (member.user as UserOption | null) ?? null,
      }));

      setMembers(result);
    } catch (error) {
      console.error('Failed to load project members:', error);
      setMembers([]);
    } finally {
      setLoadingMembers(false);
    }
  }, [id]);

  /* ═══════════════════════════════════════════════════════════
     LOAD TICKETS
  ═══════════════════════════════════════════════════════════ */

  const loadTickets = useCallback(async () => {
    if (!id) return;

    setLoadingTickets(true);

    try {
      const response = await collectPages((page, size) => ticketsApi.getAll(page, size, { project_ids: [id], }));

      setProjectTickets(response.items ?? []);
    } catch (error) {
      console.error('Failed to load project tickets:', error);
      setProjectTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProject();
    void loadMembers();
    void loadTickets();
  }, [loadProject, loadMembers, loadTickets]);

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
     AVAILABLE USERS
  ═══════════════════════════════════════════════════════════ */

  const loadAvailableUsers = useCallback(async () => {
    setLoadingAvailable(true);

    try {
      const existingIds = new Set(members.map((member) => member.user_id));
      const allUsers: UserOption[] = [];
      const seen = new Set<string>();

      if (project?.counterparty_id) {
        try {
          const customersResponse = await collectPages((page, size) => usersApi.getCustomers(project.counterparty_id, page, size));

          customersResponse.items.forEach((item) => {
            if (isUserActive(item) && !existingIds.has(item.id) && !seen.has(item.id)) {
              allUsers.push(item);
              seen.add(item.id);
            }
          });
        } catch (error) {
          console.error('Failed to load customers:', error);
        }
      }

      const usersResponse = await usersApi.directory();

      usersResponse.items.forEach((item) => {
        if (isUserActive(item) && !existingIds.has(item.id) && !seen.has(item.id)) {
          allUsers.push(item);
          seen.add(item.id);
        }
      });

      setAvailableUsers(allUsers);
    } catch (error) {
      console.error('Failed to load available users:', error);

      toast({
        title: 'Ошибка',
        description: 'Не удалось загрузить пользователей',
        variant: 'destructive',
      });
    } finally {
      setLoadingAvailable(false);
    }
  }, [members, project?.counterparty_id, toast]);

  useEffect(() => {
    if (showAddModal) {
      void loadAvailableUsers();
    }
  }, [showAddModal, loadAvailableUsers]);

  /* ═══════════════════════════════════════════════════════════
     ACTIONS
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

  const handleAddMembers = async () => {
    if (!id || !selectedUsers.size || !selectedRoles.length) return;

    setAddingMembers(true);

    try {
      for (const selectedUser of selectedUsers.values()) {
        await projectsApi.addMember(id, selectedUser.id, selectedRoles);
      }

      toast({
        variant: 'success',
        title: 'Участники добавлены',
        description: `Добавлено: ${selectedUsers.size}`,
      });

      setShowAddModal(false);
      setSelectedUsers(new Map());
      setSelectedRoles(['contributor']);
      setSearchUser('');

      await loadMembers();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description:
          typeof error?.response?.data?.detail === 'string'
            ? error.response.data.detail
            : 'Не удалось добавить участников',
        variant: 'destructive',
      });
    } finally {
      setAddingMembers(false);
    }
  };

  const toggleUser = (selectedUser: UserOption) => {
    setSelectedUsers((previous) => {
      const next = new Map(previous);

      if (next.has(selectedUser.id)) {
        next.delete(selectedUser.id);
      } else {
        next.set(selectedUser.id, selectedUser);
      }

      return next;
    });
  };

  /* ═══════════════════════════════════════════════════════════
     DISPLAY HELPERS
  ═══════════════════════════════════════════════════════════ */

  const resolveDisplay = (member: ProjectMember): UserDisplay => {
    if (member.user) {
      return {
        name: getUserName(member.user),
        email: member.user.email ?? undefined,
        isMe: member.user_id === user?.id,
      };
    }

    if (member.user_id === user?.id) {
      return {
        name: user?.full_name || user?.username || user?.email || 'Вы',
        email: user?.email ?? undefined,
        isMe: true,
      };
    }

    const directoryUser = projectUsers.find((item) => item.id === member.user_id);

    if (directoryUser) {
      return {
        name: getUserName(directoryUser),
        email: directoryUser.email ?? undefined,
        isMe: false,
      };
    }

    return {
      name: `ID: ${member.user_id.slice(0, 8)}`,
      isMe: false,
    };
  };

  const resolveUserById = (userId?: string | null): UserDisplay | null => {
    if (!userId) return null;

    if (userId === user?.id) {
      return {
        name: user?.full_name || user?.username || user?.email || 'Вы',
        email: user?.email ?? undefined,
        isMe: true,
      };
    }

    const directoryUser = projectUsers.find((item) => item.id === userId);

    if (directoryUser) {
      return {
        name: getUserName(directoryUser),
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

  const filteredAvailable = availableUsers.filter((item) => {
    const query = searchUser.trim().toLowerCase();

    if (!query) return true;

    return getUserName(item).toLowerCase().includes(query) || item.email?.toLowerCase().includes(query);
  });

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
    contractsCount,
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
    addingMembers,
    setSelectedRoles,
    selectedRoles,
    selectedUsers,
    searchUser,
    setSearchUser,
    loadingAvailable,
    filteredAvailable,
    toggleUser,
    handleAddMembers,
  };
}
