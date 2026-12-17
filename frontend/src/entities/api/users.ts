import { collectPages } from '@/shared/lib/pagination';
import api from './transport';
import type {
  CounterpartyCustomer,
  PaginatedResponse,
  SimpleUser,
} from '@/entities/types';

const userByIdCache = new Map<string, SimpleUser>();

// ==== Users API ====
let pendingDirectory: Promise<{ items: SimpleUser[]; total_items: number }> | undefined;

export const usersApi = {
  getAvatars: async (ids: string[], signal: AbortSignal): Promise<Record<string, string>> => {
    const photos: Record<string, string> = {};
    for (let i = 0; i < ids.length; i += 100) {
      const params = new URLSearchParams();
      ids.slice(i, i + 100).forEach(id => params.append('ids', id));
      const response = await api.get<Record<string, string>>('/api/v1/users/avatars', { params, signal });
      Object.assign(photos, response.data);
    }
    return photos;
  },

  directory() {
    pendingDirectory ??= collectPages(usersApi.getAllUsers).finally(() => {
      pendingDirectory = undefined;
    });
    return pendingDirectory;
  },
  // Получить клиентов (пользователей) контрагента
  getCustomers: async (
    counterpartyId: string,
    page: number = 1,
    size: number = 100
  ): Promise<PaginatedResponse<CounterpartyCustomer>> => {
    const response = await api.get<PaginatedResponse<CounterpartyCustomer>>(
      `/api/v1/counterparties/${counterpartyId}/customers`,
      { params: { page, size } }
    );
    return response.data;
  },
  getSupports: async (page: number = 1, size: number = 100): Promise<PaginatedResponse<SimpleUser>> => {
    const response = await api.get<PaginatedResponse<SimpleUser>>('/api/v1/users/supports', {
      params: { page, size }
    });
    return response.data;
  },
  // В usersApi добавьте:
  getAllUsers: async (page: number = 1, size: number = 100): Promise<PaginatedResponse<SimpleUser>> => {
    const response = await api.get<PaginatedResponse<SimpleUser>>('/api/v1/users', {
      params: { page, size }
    });
    return response.data;
  },

  getById: async (userId: string): Promise<SimpleUser> => {
    const cached = userByIdCache.get(userId);
    if (cached) return cached;

    const response = await api.get<SimpleUser>(`/api/v1/users/${userId}`);
    userByIdCache.set(userId, response.data);
    return response.data;
  },

};
