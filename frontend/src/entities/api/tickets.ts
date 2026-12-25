import { collectPages, pagesOf } from '@/shared/lib/pagination';
import { usersApi } from './users';
import api from './transport';
import type {
  Comment,
  CounterpartyCustomer,
  PaginatedResponse,
  Ticket,
  TicketListItem,
  TicketHistoryItem,
  CreateTicketInput,
  TicketStatus, ApiTicketStatus,
  TicketPriority,
} from '@/entities/types';

// ==== Predict Response ====
interface PredictResponse {
  source?: 'model' | 'rules';
  suggested_priority: TicketPriority;
  suggested_tags: { name: string; color: string }[];
  confidence: {
    priority: number;
    tags: number;
  };
}

// ==== Tickets (Заявки) API ====
export const ticketsApi = {
  // AI-помощник: определение приоритета и тегов
  predict: async (title: string, description: string): Promise<PredictResponse> => {
    const response = await api.post<PredictResponse>('/api/v1/tickets/predict', {
      title,
      description,
    });
    return response.data;
  },

  // Получить мои заявки (основной метод)
  getMy: async (
    page: number = 1,
    size: number = 10,
    status?: TicketStatus,
    priority?: TicketPriority
  ): Promise<PaginatedResponse<TicketListItem>> => {
    const response = await api.get<PaginatedResponse<TicketListItem>>('/api/v1/tickets/me', {
      params: { page, size, status, priority },
    });
    return response.data;
  },

  // Получить все заявки (для support и выше)
  // Получить все заявки с фильтрацией (единый метод)
  getAll: async (
    page: number = 1,
    size: number = 10,
    filters?: {
      status?: TicketStatus | ApiTicketStatus | (TicketStatus|ApiTicketStatus)[];  //  Поддержка массива
      priority?: TicketPriority | 'low' | 'medium' | 'high' | 'critical';
      ticket_type?: string;
      tags?: string[];
      query?: string;
      counterparty_id?: string;                //  Добавлено
      project_ids?: string[];                    //  Добавлено
      assignee_id?: string;                    //  Добавлено
      reporter_id?: string;                    //  Добавлено
      created_after?: string;
      created_before?: string;
      stage_ids?: string[];
    },
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TicketListItem>> => {
    const response = await api.post<PaginatedResponse<TicketListItem>>(
      '/api/v1/tickets/search',
      {
        //  Статусы (массив или одиночное значение)
        statuses: filters?.status
          ? (Array.isArray(filters.status) ? filters.status : [filters.status])
          : undefined,

        //  Приоритет
        priorities: filters?.priority || undefined,

        //  Тип
        type: filters?.ticket_type || undefined,

        //  Теги
        tags: filters?.tags || undefined,

        //  Поиск
        search_query: filters?.query || undefined,

        //  Контрагент
        counterparty_id: filters?.counterparty_id || undefined,

        //  Проекты (массив)
        project_ids: filters?.project_ids || undefined,

        stage_ids: filters?.stage_ids || undefined,

        //  Акторы (исполнитель и автор)
        actors: (filters?.assignee_id || filters?.reporter_id) ? {
          assignee_id: filters?.assignee_id || undefined,
          reporter_id: filters?.reporter_id || undefined,
        } : undefined,


      },
      {
        signal,
        params: {
          page, size,
          created_after: filters?.created_after || undefined,
          created_before: filters?.created_before || undefined,
        }
      }
    );
    return response.data;
  },

  // Оставляем getAllWithFilters как алиас для обратной совместимости
  // (можно удалить после рефакторинга TicketsPage)
  getAllWithFilters: async (
    page: number = 1,
    size: number = 10,
    filters?: {
      status?: TicketStatus;
      priority?: TicketPriority;
      ticket_type?: string;
      query?: string;
      tags?: string[];
    }
  ): Promise<PaginatedResponse<TicketListItem>> => {
    return ticketsApi.getAll(page, size, filters);
  },

  // Получить заявку по ID
  getById: async (id: string): Promise<Ticket> => {
    const response = await api.get<Ticket>(`/api/v1/tickets/${id}`);
    return response.data;
  },

  // Создать заявку
  create: async (data: CreateTicketInput): Promise<Ticket> => {
    const response = await api.post<Ticket>('/api/v1/tickets', data);
    return response.data;
  },

  // Обновить заявку
  update: async (id: string, data: Partial<Ticket>): Promise<Ticket> => {
    const response = await api.patch<Ticket>(`/api/v1/tickets/${id}`, data);
    return response.data;
  },

  // Получить комментарий
  getComments: async (
    ticketId: string,
    params?: {
      include_internal?: boolean;
      page?: number;
      size?: number;
    }
  ): Promise<PaginatedResponse<Comment>> => {
    const response = await api.get<PaginatedResponse<Comment>>(
      `/api/v1/tickets/${ticketId}/comments`,
      {
        params: {
          include_internal: params?.include_internal || false,
          page: params?.page || 1,
          size: params?.size || 50
        }
      }
    );
    return response.data;
  },

  // Добавить комментарий - исправлен (возвращает комментарий, а не тикет)
  addComment: async (
    ticketId: string,
    text: string,
    type: 'public' | 'internal' | 'note' = 'public'
  ): Promise<Comment> => {
    const response = await api.post<Comment>(`/api/v1/tickets/${ticketId}/comments`, {
      text,
      type
    });
    return response.data;
  },

  // Редактировать комментарий (НОВЫЙ МЕТОД)
  updateComment: async (
    ticketId: string,
    commentId: string,
    text: string
  ): Promise<Comment> => {
    const response = await api.patch<Comment>(
      `/api/v1/tickets/${ticketId}/comments/${commentId}`,
      { text }
    );
    return response.data;
  },





  // Найти тикет по номеру (если бэкенд поддерживает)
  getByNumber: async (number: string): Promise<Ticket | null> => {
    for await (const batch of pagesOf(ticketsApi.getAll)) {
      const match = batch.find(ticket => ticket.number === number);
      if (match) {
        const ticket = await ticketsApi.getById(match.id);
        return {
          ...ticket,
          reporter: match.reporter?.id === ticket.reporter_id ? match.reporter : ticket.reporter,
          assignee: match.assignee?.id === ticket.assignee_id ? match.assignee : ticket.assignee,
        };
      }
    }
    return null;
  },


  // Добавить метод для получения сотрудников контрагента (для фильтра по инициатору)
  getCompanyUsers: async (counterpartyId: string): Promise<CounterpartyCustomer[]> => {
    return (await collectPages((page, size) => usersApi.getCustomers(counterpartyId, page, size))).items;
  },
  // Назначить исполнителя
  assignTicket: async (ticketId: string, assigneeId: string | null): Promise<Ticket> => {
    const response = await api.post<Ticket>(`/api/v1/tickets/${ticketId}/assign`, {
      assignee_id: assigneeId
    });
    return response.data;
  },

  // Изменить статус тикета
  updateTicketStatus: async (ticketId: string, status: TicketStatus, reason?: string): Promise<Ticket> => {
    const response = await api.patch<Ticket>(`/api/v1/tickets/${ticketId}/status`, {
      new_status: status, reason
    });
    return response.data;
  },

  // Получить ответы на комментарий
  getCommentReplies: async (
    commentId: string,
    params?: {
      include_internal?: boolean;
      page?: number;
      size?: number;
    }
  ): Promise<PaginatedResponse<Comment>> => {
    const response = await api.get<PaginatedResponse<Comment>>(
      `/api/v1/tickets/comments/${commentId}/replies`,
      {
        params: {
          include_internal: params?.include_internal || false,
          page: params?.page || 1,
          size: params?.size || 10
        }
      }
    );
    return response.data;
  },

  // Ответить на комментарий
  replyToComment: async (
    ticketId: string,
    commentId: string,
    text: string,
    type: 'public' | 'internal' | 'note' = 'public'
  ): Promise<Comment> => {
    const response = await api.post<Comment>(
      `/api/v1/tickets/${ticketId}/comments/${commentId}/replies`,
      { text, type }
    );
    return response.data;
  },

  // Редактировать комментарий (обновлённый путь)
  editComment: async (
    ticketId: string,
    commentId: string,
    text: string
  ): Promise<Comment> => {
    const response = await api.patch<Comment>(
      `/api/v1/tickets/${ticketId}/comments/${commentId}`,
      { text }
    );
    return response.data;
  },

  // Удалить комментарий (обновлённый путь)
  deleteComment: async (
    ticketId: string,
    commentId: string
  ): Promise<void> => {
    await api.delete(`/api/v1/tickets/${ticketId}/comments/${commentId}`);
  },
  // Получить реакции комментария
  getCommentReactions: async (commentId: string): Promise<{ reaction_counts: Record<string, number>; user_reactions: string[] }> => {
    const response = await api.get(`/api/v1/tickets/comments/${commentId}/reactions`);
    return response.data;
  },

  // Поставить/убрать реакцию
  toggleReaction: async (commentId: string, reactionType: string): Promise<void> => {
    await api.post(`/api/v1/tickets/comments/${commentId}/reactions`, {
      reaction_type: reactionType
    });
  },

  deletePermanently: async (id: string, number: string) => {
    await api.delete(`/api/v1/tickets/${id}/permanent`, { params: { number } });
  },

  archiveTicket: (ticketId: string) =>
    api.delete(`/api/v1/tickets/${ticketId}`).then(r => r.data),

  getHistory: async (ticketId: string, page = 1, size = 50) => {
    const response = await api.get<PaginatedResponse<TicketHistoryItem>>(`/api/v1/tickets/${ticketId}/history`, {
      params: { page, size },
    });
    return response.data;
  },

    search: async (page = 1, size = 20, filters?: any) => {
    const r = await api.post('/api/v2/tickets/search', filters ?? {}, { params: { page, size } });
    return r.data;
  },


};
