import { displayFields } from '@/shared/lib/displayText';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import api, { API_URL, tokenStorage } from './transport';
import type { PaginatedResponse } from '@/entities/types';

// ═══ Notifications API ═══

export interface Notification {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  data: Record<string, any> | null;
}

export interface UnreadCountResponse {
  unread_count: number;
}

export interface NotificationStreamPayload {
  type: 'notification';
  notification: Notification;
}

function getNotificationStreamUrl() {
  return (
    import.meta.env.VITE_NOTIFICATIONS_STREAM_URL ||
    `${API_URL}/api/v1/notifications/stream`
  );
}

function getAccessTokenForSSE(): string | null {
  // Используем тот же источник токена что и в apiClient
  return tokenStorage.getAccessToken();
}

function parseNotificationStreamData(raw: string): NotificationStreamPayload | null {
  if (!raw?.trim()) return null;

  // 1. Сначала пробуем как обычный JSON
  try {
    return JSON.parse(raw);
  } catch {
    // fallback ниже
  }

  // 2. Fallback для python dict string:
  // {'a': 1, 'b': False} -> {"a": 1, "b": false}
  try {
    const normalized = raw
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false')
      .replace(/\bNone\b/g, 'null')
      .replace(/'/g, '"');

    return JSON.parse(normalized);
  } catch (err) {
    console.error('[notifications] Failed to parse stream payload:', err, raw);
    return null;
  }
}
const NOTIFICATIONS_BASE = '/api/v1';
export const notificationsApi = {
  getAll: async (page = 1, size = 20, unreadOnly = false, signal?: AbortSignal, company?: string, types?:string[]) => {
    const response = await api.get<PaginatedResponse<Notification>>(`${NOTIFICATIONS_BASE}/notifications`, {
      signal,
      params: { page, size, unread_only: unreadOnly, ...params(company ?? "", types) }, paramsSerializer:{indexes:null},
    });
    return response.data;
  },

  getUnreadCount: async (signal?: AbortSignal, company?:string, types?:string[]): Promise<number> => {
    const response = await api.get(`${NOTIFICATIONS_BASE}/notifications/unread-count`, { signal, params:params(company ?? "", types), paramsSerializer:{indexes:null} });
    return response.data.unread_count;
  },

  markAsRead: async (notificationId: string) => {
    const response = await api.patch(`${NOTIFICATIONS_BASE}/notifications/${notificationId}/read`);
    return response.data;
  },

  markAllAsRead: async (company?:string, types?:string[]) => {
    await api.patch(`${NOTIFICATIONS_BASE}/notifications/read-all`, null, {params:params(company ?? "", types), paramsSerializer:{indexes:null}});
  },

  // SSE stream
  stream: async ({
    signal,
    onNotification,
    onOpen,
    onError,
  }: {
    signal: AbortSignal;
    onNotification: (notification: Notification, payload: NotificationStreamPayload) => void;
    onOpen?: () => void;
    onError?: (err: any) => void;
  }) => {
    const token = getAccessTokenForSSE();
    if (!token) throw new Error('No access token for notifications stream');

    return fetchEventSource(getNotificationStreamUrl(), {
      method: 'GET',
      signal,
      openWhenHidden: true,
      headers: {
        Accept: 'text/event-stream',
        Authorization: `Bearer ${token}`,
      },

      async onopen(response) {
        if (!response.ok) {
          throw new Error(`SSE open failed: ${response.status}`);
        }
        onOpen?.();
      },

      onmessage(event) {
        if (!event.data) return;

        const payload = parseNotificationStreamData(event.data);
        if (!payload) return;

        if (payload.type === 'notification' && payload.notification) {
          const clean = displayFields(payload);
          onNotification(clean.notification, clean);
        }
      },

      onclose() {
        throw new Error('SSE connection closed');
      },

      onerror(err) {
        console.error('[notifications] SSE error:', err);
        onError?.(err);
        return 3000; // retry
      },
    });
  },
};

export type Delivery = 'email' | 'in_app';
export type EventKind = 'ticket_created' | 'ticket_assigned' | 'ticket_status_changed' | 'comment_added' | 'task_assigned' | 'task_review_requested' | 'task_approved' | 'task_returned' | 'task_testing';
export type DeliveryRules = Record<EventKind,Delivery[]>;
export type Preferences = {channels:DeliveryRules; inherited:boolean};

const preferencesUrl = NOTIFICATIONS_BASE+'/notifications/preferences';
const params = (company:string,types?:string[]) => ({counterparty_id:company || undefined, type:types?.length ? types : undefined});
export const preferenceApi = {
  read: async (company:string,signal:AbortSignal) =>
    (await api.get<Preferences>(preferencesUrl,{params:params(company),signal})).data,
  save: async (company:string, channels:DeliveryRules) =>
    (await api.put<Preferences>(preferencesUrl,{channels},{params:params(company)})).data,
  reset: async (company:string) =>
    (await api.delete<Preferences>(preferencesUrl,{params:params(company)})).data,
};
