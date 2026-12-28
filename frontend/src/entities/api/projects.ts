import api from './transport';
import type {
  PaginatedResponse,
  ProjectStatus,
  ProjectStageResponse,
  Project,
  CreateProjectInput,
  UpdateProjectInput,
  KeySuggestionResponse,
  KeyAvailabilityResponse,
} from '@/entities/types';

// ==================== PROJECTS API ====================
type StageCreatePayload = Pick<ProjectStageResponse, 'name' | 'execution_order' | 'planned_start' | 'planned_end'> & {
  description?: string;
};
type StageUpdatePayload = Partial<Pick<ProjectStageResponse,
  'name' | 'description' | 'planned_start' | 'planned_end' | 'responsible_id' | 'completion_criteria'>>;

export interface ProjectMemberResponse {
  display_name?: string | null;
  avatar_url?: string | null;
  user_id: string;
  project_roles: string[];
  is_active: boolean;
}

export interface AddMemberRequest {
  user_id: string;
  project_role: 'owner' | 'manager' | 'member' | 'viewer' | 'customer' | 'customer_admin';
}

export interface AddMembersRequest {
  members: AddMemberRequest[];
}
export const projectsApi = {
  // Получить список проектов (с пагинацией)
 getAll: async (
  page: number = 1,
  size: number = 10,
  filters?: {
    counterparty_id?: string;
    statuses?: string[];
    q?: string;
  },
  signal?: AbortSignal
): Promise<PaginatedResponse<Project>> => {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('size', String(size));

  if (filters?.counterparty_id) {
    params.set('counterparty_id', filters.counterparty_id);
  }

  if (filters?.statuses?.length) {
    filters.statuses.forEach((s) => params.append('statuses', s));
  }

  if (filters?.q) {
    params.set('q', filters.q);
  }

  const response = await api.get<PaginatedResponse<Project>>(
    `/api/v1/projects?${params.toString()}`, { signal }
  );
  return response.data;
},

  // Получить проект по ID
  getById: async (id: string): Promise<Project> => {
    const response = await api.get<Project>(`/api/v1/projects/${id}`);
    return response.data;
  },

  // Создать проект
  create: async (data: CreateProjectInput): Promise<Project> => {
    const response = await api.post<Project>('/api/v1/projects', data);
    return response.data;
  },

  // Обновить проект
  update: async (id: string, data: UpdateProjectInput): Promise<Project> => {
    const response = await api.patch<Project>(`/api/v1/projects/${id}`, data);
    return response.data;
  },

  // Архивировать проект
  archive: async (id: string): Promise<Project> => {
    const response = await api.delete<Project>(
      `/api/v1/projects/${id}`
    );
    return response.data;
  },

  // Получить проекты контрагента
  getByCounterparty: async (
    counterpartyId: string,
    page: number = 1,
    size: number = 10
  ): Promise<PaginatedResponse<Project>> => {
    const response = await api.get<PaginatedResponse<Project>>('/api/v1/projects', {
      params: { page, size, counterparty_id: counterpartyId },
    });
    return response.data;
  },


  getMembers: async (projectId: string): Promise<ProjectMemberResponse[]> => {
    const response = await api.get<ProjectMemberResponse[]>(
      `/api/v1/projects/${projectId}/members`
    );
    return response.data;
  },

  // 🔥 НОВЫЙ API: добавление участника с массивом ролей
  addMember: async (projectId: string, userId: string, roles: string[]): Promise<any> => {
    const response = await api.post(`/api/v1/projects/${projectId}/members`, {
      user_id: userId,
      project_roles: roles,
    });
    return response.data;
  },

  // 🔥 НОВЫЙ API: добавление нескольких участников
  addMembers: async (projectId: string, members: Array<{ user_id: string; project_roles: string[] }>): Promise<void> => {
    await Promise.all(
      members.map(member =>
        api.post(`/api/v1/projects/${projectId}/members`, {
          user_id: member.user_id,
          project_roles: member.project_roles,
        })
      )
    );
  },

  // 🔥 НОВЫЙ API: удаление участника
  removeMember: async (projectId: string, userId: string): Promise<void> => {
    await api.delete(`/api/v1/projects/${projectId}/members/${userId}`);
  },

  // Получить мои проекты (для customer)
  getMyProjects: async (
    role: 'all' | 'owner' | 'member' = 'all',
    page: number = 1,
    size: number = 10,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<Project>> => {
    const response = await api.get<PaginatedResponse<Project>>('/api/v1/projects/my', {
      signal,
      params: { owner_only: role === 'owner', include_company: role === 'all', page, size },
    });
    return response.data;
  },

  // Выдаёт ключ по названию
  getKeySuggestion: async (
    name: string
  ): Promise<KeySuggestionResponse> => {
    const response = await api.get<KeySuggestionResponse>(
      '/api/v1/projects/key-suggestion',
      {
        params: { name },
      }
    );

    return response.data;
  },

  // Проверяет ключ на доступность
  checkKeyAvailability: async (
    key: string
  ): Promise<KeyAvailabilityResponse> => {
    const response = await api.get<KeyAvailabilityResponse>(
      `/api/v1/projects/keys/${encodeURIComponent(key)}`
    );

    return response.data;
  },

  // Создать этап (возвращает проект)
  createStage: async (projectId: string, payload: StageCreatePayload): Promise<Project> => {
    const response = await api.post<Project>(`/api/v1/projects/${projectId}/stages`, payload);
    return response.data;
  },

  // Обновить этап (возвращает этап)
  updateStage: async (projectId: string, stageId: string, payload: StageUpdatePayload): Promise<ProjectStageResponse> => {
    const response = await api.patch<ProjectStageResponse>(
      `/api/v1/projects/${projectId}/stages/${stageId}`,
      payload
    );
    return response.data;
  },

  // Удалить этап (возвращает проект)
  deleteStage: async (projectId: string, stageId: string): Promise<Project> => {
    const response = await api.delete<Project>(`/api/v1/projects/${projectId}/stages/${stageId}`);
    return response.data;
  },

  // Изменить порядок (возвращает проект)
  reorderStages: async (projectId: string, order: string[][]): Promise<Project> => {
    const response = await api.patch<Project>(`/api/v1/projects/${projectId}/stages/order`, {
      new_order: order,
    });
    return response.data;
  },

  // Начать этап (возвращает проект)
  setStageStatus: async (projectId:string, stageId:string, status:string):Promise<Project> =>
    (await api.patch<Project>(`/api/v1/projects/${projectId}/stages/${stageId}/status`, null, {params:{new_status:status}})).data,

  startStage: async (projectId: string, stageId: string): Promise<Project> => {
    const response = await api.post<Project>(`/api/v1/projects/${projectId}/stages/${stageId}/start`);
    return response.data;
  },

  // Завершить этап (возвращает проект)
  completeStage: async (projectId: string, stageId: string): Promise<Project> => {
    const response = await api.post<Project>(`/api/v1/projects/${projectId}/stages/${stageId}/complete`);
    return response.data;
  },

  // Пропустить этап (возвращает проект)
  skipStage: async (projectId: string, stageId: string): Promise<Project> => {
    const response = await api.post<Project>(`/api/v1/projects/${projectId}/stages/${stageId}/skip`);
    return response.data;
  },

  // Назначение нескольких исполнителей этапа
setStageAssignees: async (
  projectId: string,
  stageId: string,
  userIds: string[]
): Promise<ProjectStageResponse> => {
  const response = await api.patch<ProjectStageResponse>(
    `/api/v1/projects/${projectId}/stages/${stageId}/assignees`,
    {
      user_ids: userIds,
    }
  );

  return response.data;
},
  // Приостановить этап
  pauseStage: async (projectId: string, stageId: string): Promise<Project> => {
    const response = await api.post<Project>(`/api/v1/projects/${projectId}/stages/${stageId}/pause`);
    return response.data;
  },

  // Возобновить этап
  resumeStage: async (projectId: string, stageId: string): Promise<Project> => {
    const response = await api.post<Project>(`/api/v1/projects/${projectId}/stages/${stageId}/resume`);
    return response.data;
  },

    changeStatus: async (id: string, status: ProjectStatus): Promise<Project> => {
    const response = await api.patch<Project>(`/api/v1/projects/${id}/status`, { status });
    return response.data;
  },


};

// projectsApi в client.ts
