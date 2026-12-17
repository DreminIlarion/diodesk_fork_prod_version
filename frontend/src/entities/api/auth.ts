import api, { tokenStorage } from './transport';
import type {
  User,
  UserProfile,
  RegisterInput,
} from '@/entities/types';

// ==== Типы ====
interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_at: number;
}

async function getMyProfile(): Promise<User> {
  const {data} = await api.get<Omit<User, 'user_id' | 'role'>>('/api/v1/users/me');
  return {...data, user_id: data.id, role: data.roles[0]};
}

// ==== Auth API ====
export const authApi = {
  removeAvatar: async (): Promise<UserProfile> => {
    const response = await api.delete<UserProfile>('/api/v1/users/me/avatar');
    return response.data;
  },

  // Вход
  login: async (identifier: string, password: string): Promise<AuthTokens> => {
    const formData = new URLSearchParams();
    formData.append('grant_type', 'password');
    formData.append('username', identifier);
    formData.append('password', password);
    formData.append('scope', '');
    formData.append('client_id', 'string');
    formData.append('client_secret', 'string');

    const response = await api.post<AuthTokens>('/api/v1/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    // Автоматически сохраняем токены при логине
    tokenStorage.setTokens(
      response.data.access_token,
      response.data.refresh_token,
      response.data.expires_at
    );

    return response.data;
  },

  // Выход
  logout: () => {
    tokenStorage.clearTokens();
    window.location.href = '/login';
  },

  // Получить текущего пользователя
  getMe: getMyProfile,

  // Загрузить аватар
  uploadAvatar: async (file: File): Promise<UserProfile> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post<UserProfile>('/api/v1/users/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Регистрация по приглашению
  register: async (token: string, data: RegisterInput): Promise<User> => {
    const response = await api.post<User>(`/api/v1/auth/register/${token}`, data);
    return response.data;
  },

  getMyProfile,

};
