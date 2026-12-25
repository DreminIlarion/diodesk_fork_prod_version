import { displayFields } from '@/shared/lib/displayText';
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');

// Создаем экземпляр axios
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ==== Хелперы для работы с токенами ====
const TOKEN_KEYS = {
  ACCESS: 'access_token',
  REFRESH: 'refresh_token',
  EXPIRES_AT: 'token_expires_at',
} as const;

// Event dispatcher для уведомлений об обновлении токена
const tokenEventTarget = new EventTarget();
export const onTokenRefreshed = (callback: () => void) => {
  tokenEventTarget.addEventListener('tokenRefreshed', callback);
  return () => tokenEventTarget.removeEventListener('tokenRefreshed', callback);
};

export const tokenStorage = {
  getAccessToken: (): string | null => {
    return localStorage.getItem(TOKEN_KEYS.ACCESS);
  },

  getRefreshToken: (): string | null => {
    return localStorage.getItem(TOKEN_KEYS.REFRESH);
  },

  setTokens: (accessToken: string, refreshToken: string, expiresAt: number) => {
    localStorage.setItem(TOKEN_KEYS.ACCESS, accessToken);
    localStorage.setItem(TOKEN_KEYS.REFRESH, refreshToken);
    localStorage.setItem(TOKEN_KEYS.EXPIRES_AT, expiresAt.toString());

    // Уведомляем подписчиков об обновлении токена
    tokenEventTarget.dispatchEvent(new Event('tokenRefreshed'));
  },

  clearTokens: () => {
    localStorage.removeItem(TOKEN_KEYS.ACCESS);
    localStorage.removeItem(TOKEN_KEYS.REFRESH);
    localStorage.removeItem(TOKEN_KEYS.EXPIRES_AT);
    localStorage.removeItem('user');
  },

  isTokenExpired: (): boolean => {
    const expiresAt = localStorage.getItem(TOKEN_KEYS.EXPIRES_AT);
    if (!expiresAt) return true;
    // Добавляем буфер в 30 секунд, чтобы обновить токен заранее
    const bufferSeconds = 30;
    return Date.now() >= (parseInt(expiresAt) - bufferSeconds) * 1000;
  }
};

// ==== Флаг для предотвращения множественных refresh запросов ====
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  config: InternalAxiosRequestConfig;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach(promise => {
    if (error) {
      promise.reject(error);
    } else if (token && promise.config.headers) {
      promise.config.headers.Authorization = `Bearer ${token}`;
      promise.resolve(api(promise.config));
    } else {
      promise.reject(new Error('No token provided'));
    }
  });
  failedQueue = [];
};

// Интерцептор для добавления токена
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (config.data && typeof config.data==='object' &&
      /^\/api\/v[12]\/(tasks|projects|products|counterparties|feedbacks|tickets|contracts|comments)(?:\/|$)/.test(config.url ?? '')) {
    config.data = displayFields(config.data);
  }
  const token = tokenStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Интерцептор для обработки ошибок с бесшовным обновлением токена
api.interceptors.response.use(
  (response) => {
    if (response.data && typeof response.data==='object' && !response.config.responseType?.match(/blob|arraybuffer/)) {
      response.data = displayFields(response.data);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Если ошибка не 401 или запрос уже повторялся - просто отклоняем
    if (error.response?.status !== 401 || originalRequest._retry || originalRequest.url === '/api/v1/auth/login') {
      return Promise.reject(error);
    }

    // Если уже идет процесс обновления - добавляем запрос в очередь
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject, config: originalRequest });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    const refreshToken = tokenStorage.getRefreshToken();

    if (!refreshToken) {
      // Нет refresh токена - выходим
      tokenStorage.clearTokens();
      window.location.href = '/login';
      return Promise.reject(error);
    }

    try {
      // Вызываем ручку обновления токена
      const response = await axios.post(`${API_URL}/api/v1/auth/refresh`, {
        refresh_token: refreshToken,
      });

      const { access_token, refresh_token, expires_at } = response.data;

      // Сохраняем новые токены
      tokenStorage.setTokens(access_token, refresh_token, expires_at);

      // Обновляем заголовок для оригинального запроса
      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
      }

      // Обрабатываем очередь ожидающих запросов
      processQueue(null, access_token);

      // Повторяем оригинальный запрос
      return api(originalRequest);

    } catch (refreshError) {
      // Refresh токен тоже протух или невалиден - очищаем всё и редирект на логин
      console.error('Refresh token failed:', refreshError);
      tokenStorage.clearTokens();
      processQueue(refreshError as Error, null);
      window.location.href = '/login';
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
