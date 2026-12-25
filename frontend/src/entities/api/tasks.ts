import api from './transport';
import type {
  PaginatedResponse,
  TaskBrief,
  TaskKanbanFilters,
  TaskKanbanResponse,
  TaskKanbanContext,
  TaskCreateInput,
  TaskResponse,
  TaskUpdateInput,
  TaskStatus,
  TaskAssignInput,
  TaskRequestReviewInput,
  TaskReviewInput,
} from '@/entities/types';

// ==== Tasks API ====
export const tasksApi = {
  getById: async (id: string, signal?: AbortSignal) => {
    const response = await api.get<TaskResponse>(`/api/v1/tasks/${id}`, { signal });
    return response.data;
  },

  // Получить Kanban-доску
    getKanban: async (
    context: TaskKanbanContext,
    filters?: TaskKanbanFilters,
    signal?: AbortSignal
  ): Promise<TaskKanbanResponse> => {
    const searchParams = new URLSearchParams();
    searchParams.append('page', String(filters?.page ?? 1));
    searchParams.append('size', String(filters?.size ?? 20));
    searchParams.append('overdue_only', String(filters?.overdue_only ?? false));

    if (filters?.priorities && filters.priorities.length > 0) {
      filters.priorities.forEach(p => searchParams.append('priorities', p));
    }

    if (filters?.stage_ids && filters.stage_ids.length > 0) {
      filters.stage_ids.forEach(id => searchParams.append('stage_ids', id));
    }

    const response = await api.post<TaskKanbanResponse>(
      '/api/v1/tasks/kanban',
      context,
      { params: searchParams, signal }
    );

    return response.data;
  },

  // Создать задачу
  create: async (data: TaskCreateInput): Promise<TaskResponse> => {
    const response = await api.post<TaskResponse>('/api/v1/tasks', data);
    return response.data;
  },

  // Редактировать задачу
  update: async (
    taskId: string,
    data: TaskUpdateInput
  ): Promise<TaskResponse> => {
    const response = await api.patch<TaskResponse>(`/api/v1/tasks/${taskId}`, data);
    return response.data;
  },

  // Архивировать задачу
  archive: async (taskId: string): Promise<TaskResponse> => {
    const response = await api.delete<TaskResponse>(`/api/v1/tasks/${taskId}`);
    return response.data;
  },

  // Сменить статус
  changeStatus: async (
    taskId: string,
    newStatus: TaskStatus
  ): Promise<TaskResponse> => {
    const response = await api.post<TaskResponse>(`/api/v1/tasks/${taskId}/status`, {
      new_status: newStatus,
    });

    return response.data;
  },

  // Назначить исполнителя
  assign: async (
    taskId: string,
    data: TaskAssignInput
  ): Promise<TaskResponse> => {
    const response = await api.post<TaskResponse>(`/api/v1/tasks/${taskId}/assign`, data);
    return response.data;
  },

  // Запросить ревью
  requestReview: async (
    taskId: string,
    data: TaskRequestReviewInput
  ): Promise<TaskResponse> => {
    const response = await api.post<TaskResponse>(
      `/api/v1/tasks/${taskId}/request-review`,
      data
    );

    return response.data;
  },

  // Провести ревью
  review: async (
    taskId: string,
    data: TaskReviewInput
  ): Promise<TaskResponse> => {
    const response = await api.post<TaskResponse>(`/api/v1/tasks/${taskId}/review`, data);
    return response.data;
  },

  setParent: async (taskId: string, parentTaskId: string | null) => {
  await api.patch(`/api/v1/tasks/${taskId}/parent`, { parentTaskId });
},

getSubtasks: async (taskId: string, page = 1, size = 10) => {
  const r = await api.get<PaginatedResponse<TaskBrief>>(`/api/v1/tasks/${taskId}/subtasks`, { params: { page, size } });
  return r.data;
},

getRelated: async (taskId: string, page = 1, size = 10) => {
  const r = await api.get<PaginatedResponse<TaskBrief>>(`/api/v1/tasks/${taskId}/related`, { params: { page, size } });
  return r.data;
},

linkRelated: async (taskId: string, relatedTaskId: string) => {
  await api.put(`/api/v1/tasks/${taskId}/related/${relatedTaskId}`);
},

unlinkRelated: async (taskId: string, relatedTaskId: string) => {
  await api.delete(`/api/v1/tasks/${taskId}/related/${relatedTaskId}`);
},

  search: async (page = 1, size = 20, filters?: any) => {
    const r = await api.post('/api/v2/tasks/search', filters ?? {}, { params: { page, size } });
    return r.data;
  },
};
