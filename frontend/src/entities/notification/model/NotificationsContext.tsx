import { useLocation } from 'react-router-dom';
import { refreshTicketEvents } from '@/entities/ticket/cache';
import type { Notification } from '@/entities/api/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNotificationKeys } from './queries';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { notificationsApi, onTokenRefreshed } from '@/entities/api/client';


interface NotificationsContextValue {
  unreadCount: number;
}

const NotificationsContext = createContext<NotificationsContextValue>({
  unreadCount: 0,
});

export function useNotifications() {
  return useContext(NotificationsContext);
}

const ORIGINAL_TITLE = document.title || 'DIO Desk';

export function NotificationsProvider({ children }: { children: ReactNode }) {


  const client = useQueryClient();
  const { account, count, enabled: signedIn } = useNotificationKeys();
  const { pathname } = useLocation();
  const enabled = signedIn && !['/forgot-password', '/reset-password'].includes(pathname);
  const { data: unreadCount = 0 } = useQuery({
    queryKey: count,
    queryFn: ({ signal }) => notificationsApi.getUnreadCount(signal),
    enabled,
  });
  const [tokenRefreshTrigger, setTokenRefreshTrigger] = useState(0);

  const blinkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Подписка на обновление токена
  useEffect(() => {
    if (!account) {
      setTokenRefreshTrigger(0);
      return;
    }
    const unsubscribe = onTokenRefreshed(() => {
      console.log('[notifications] token refreshed, will reconnect SSE');
      setTokenRefreshTrigger(prev => prev + 1);
    });

    return () => {
      unsubscribe();
    };
  }, [account]);

  // SSE
  useEffect(() => {
    if (!account || !enabled) return;

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ids = new Set<string>();
    const numbers = new Set<string>();
    let reconnect = false;
    const refresh = () => {
      if (controller.signal.aborted) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const root = ['notifications', account];
        if (client.isMutating({ mutationKey: root }) || client.isMutating({ mutationKey: ['tickets'] })) {
          refresh();
          return;
        }
        void client.invalidateQueries({ queryKey: root });
        if (reconnect || ids.size || numbers.size) {
          refreshTicketEvents(client, ids, numbers, reconnect);
          ids.clear();
          numbers.clear();
          reconnect = false;
        }
      }, 250);
    };
    let connected = false;

    notificationsApi.stream({
      signal: controller.signal,
      onOpen: () => {
        if (connected || tokenRefreshTrigger > 0) {
          reconnect = true;
          refresh();
        }
        connected = true;
      },
      onNotification: (event: Notification) => {
        if (event.type.toLowerCase().startsWith('ticket_')) {
          if (event.data?.ticket_id) ids.add(String(event.data.ticket_id));
          if (event.data?.number) numbers.add(String(event.data.number));
        }
        refresh();
      },
      onError: (err) => {
        console.error('[notifications] stream error:', err);
      },
    }).catch(err => {
      if (!controller.signal.aborted) {
        console.error('[notifications] stream fatal error:', err);
      }
    });

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [account, enabled, client, tokenRefreshTrigger]);

  // Мигание title
  useEffect(() => {
    if (blinkIntervalRef.current) {
      clearInterval(blinkIntervalRef.current);
      blinkIntervalRef.current = null;
    }

    if (unreadCount <= 0) {
      document.title = ORIGINAL_TITLE;
      return;
    }

    const notifTitle = `(${unreadCount}) Новые уведомления!`;
    let showOriginal = false;

    document.title = notifTitle;

    blinkIntervalRef.current = setInterval(() => {
      showOriginal = !showOriginal;
      document.title = showOriginal ? ORIGINAL_TITLE : notifTitle;
    }, 1500);

    return () => {
      if (blinkIntervalRef.current) {
        clearInterval(blinkIntervalRef.current);
        blinkIntervalRef.current = null;
      }
      document.title = ORIGINAL_TITLE;
    };
  }, [unreadCount]);

  return (
    <NotificationsContext.Provider value={{ unreadCount }}>
      {children}
    </NotificationsContext.Provider>
  );
}
