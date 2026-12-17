import { isAxiosError } from 'axios';
import { create } from 'zustand';
import { authApi } from '@/entities/api/client';
import type { User } from '@/entities/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => void;
  fetchUser: () => Promise<void>;
  setUser: (user: User) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: (() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  })(),
  isAuthenticated: !!localStorage.getItem('access_token'),
  isLoading: false,
  error: null,

  login: async (identifier: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const tokens = await authApi.login(identifier, password);
      
      // Сохраняем токены
      localStorage.setItem('access_token', tokens.access_token);
      localStorage.setItem('refresh_token', tokens.refresh_token);
      
      // Также в cookies
      document.cookie = `access_token=${tokens.access_token}; path=/; max-age=${tokens.expires_at}`;
      document.cookie = `refresh_token=${tokens.refresh_token}; path=/; max-age=2592000`;
      
      // Получаем пользователя
      const user = await authApi.getMe().catch(error => {
        get().logout();
        throw error;
      });
      localStorage.setItem('user', JSON.stringify(user));
      
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error: unknown) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      const message = status === 429 ? 'Слишком много попыток входа. Попробуйте позже.'
        : status === 401 ? 'Проверьте логин или электронную почту и пароль.'
        : 'Не удалось войти. Попробуйте ещё раз.';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    document.cookie = 'access_token=; path=/; max-age=0';
    document.cookie = 'refresh_token=; path=/; max-age=0';
    set({ user: null, isAuthenticated: false });
  },

  fetchUser: async () => {
    if (!localStorage.getItem('access_token')) {
      set({ user: null, isAuthenticated: false });
      return;
    }
    
    const sessionId = get().user?.id;
    try {
      const user = await authApi.getMyProfile();
      if (get().isAuthenticated && get().user?.id === sessionId && (!sessionId || user.id === sessionId)) {
        get().setUser(user);
      }
    } catch {
      // Keep the current session on a temporary profile error. Transport handles expired tokens.
    }
  },

  setUser: (user: User) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  clearError: () => set({ error: null }),
}));
