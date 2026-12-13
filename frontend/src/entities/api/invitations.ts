import api from './transport';
import type {
  PaginatedResponse,
  Invitation,
  InvitationCreate,
} from '@/entities/types';

// ==== Invitations API ====
export const invitationsApi = {
  // Получить список приглашений (с пагинацией)
  getAll: async (page: number = 1, size: number = 10): Promise<PaginatedResponse<Invitation>> => {
    const response = await api.get<PaginatedResponse<Invitation>>('/api/v1/invitations', {
      params: { page, size },
    });
    return response.data;
  },

  // Получить приглашение по ID
  getById: async (id: string): Promise<Invitation> => {
    const response = await api.get<Invitation>(`/api/v1/invitations/${id}`);
    return response.data;
  },

  // Отправить приглашение (ВАЖНО: assigned_role, не role!)
  send: async (data: InvitationCreate): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/api/v1/invitations', data);
    return response.data;
  },

  // Отозвать приглашение
  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/v1/invitations/${id}`);
  },
};
