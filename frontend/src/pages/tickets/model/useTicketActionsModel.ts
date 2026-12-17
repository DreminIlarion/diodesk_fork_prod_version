import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ticketsApi, usersApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { TicketListItem, SimpleUser } from '@/entities/types';
import { useToast } from '@/shared/ui/use-toast';
import { STATUS_MAP } from './config';

export function useTicketActionsModel({
  ticket,
  onTicketUpdated,
}: {
  ticket: TicketListItem;
  onTicketUpdated?: () => void;
}) {

  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);

  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [archiving, setArchiving] = useState(false);
    const [copying, setCopying] = useState(false);

  const [showAssigneeMenu, setShowAssigneeMenu] = useState(false);
  const [supportUsers, setSupportUsers] = useState<SimpleUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingAssignee, setUpdatingAssignee] = useState(false);

  const ref = useRef<HTMLDivElement>(null); // контейнер кнопки
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [menuStyle, setMenuStyle] = useState<React.CSSProperties | null>(null);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setShowAssigneeMenu(false);
    setMenuStyle(null);
  }, []);

  // ---------------------------------------------------------------------------
  // Позиционирование меню (portal + fixed)
  // ---------------------------------------------------------------------------

  const recalcMenu = useCallback(() => {
    const btn = buttonRef.current;
    const menu = menuRef.current;

    if (!btn) return;

    const btnRect = btn.getBoundingClientRect();

    const MENU_W = 270;
    const GAP = 8;
    const PAD = 8;

    // если меню уже в DOM — берём реальную высоту, иначе fallback
    const menuH = menu?.offsetHeight ?? 320;

    const spaceBelow = window.innerHeight - btnRect.bottom - GAP;
    const spaceAbove = btnRect.top - GAP;

    const shouldOpenUp = menuH > spaceBelow && spaceAbove > spaceBelow;

    let top = shouldOpenUp
      ? btnRect.top - menuH - GAP
      : btnRect.bottom + GAP;

    let left = btnRect.right - MENU_W;

    // clamp по экрану
    left = Math.max(PAD, Math.min(left, window.innerWidth - MENU_W - PAD));
    top = Math.max(PAD, Math.min(top, window.innerHeight - menuH - PAD));

    setOpenUp(shouldOpenUp);
    setMenuStyle({
      position: 'fixed',
      top,
      left,
      width: MENU_W,
      zIndex: 2500,
    });
  }, []);

  useEffect(() => {
    if (!open) return;

    // 1) первичный расчёт
    recalcMenu();

    // 2) ещё раз после отрисовки (чтобы высота меню была реальная)
    const raf = requestAnimationFrame(() => recalcMenu());

    return () => cancelAnimationFrame(raf);
  }, [open, showAssigneeMenu, recalcMenu]);

  useEffect(() => {
    if (!open) return;

    const onAnyScrollOrResize = (e: Event) => {
      const target = e.target;

      // если скроллят внутри самого меню — не пересчитываем
      if (target instanceof Node && menuRef.current?.contains(target)) return;

      recalcMenu();
    };

    // capture=true, чтобы ловить скролл внутри колонок/контейнеров канбана
    window.addEventListener('scroll', onAnyScrollOrResize, true);
    window.addEventListener('resize', onAnyScrollOrResize);

    return () => {
      window.removeEventListener('scroll', onAnyScrollOrResize, true);
      window.removeEventListener('resize', onAnyScrollOrResize);
    };
  }, [open, recalcMenu]);

  // ---------------------------------------------------------------------------
  // Закрытие кликом снаружи (учитываем portal)
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!open) return;

    const handler = (event: MouseEvent) => {
      const target = event.target as Node;

      const inButton = ref.current?.contains(target);
      const inMenu = menuRef.current?.contains(target);

      if (inButton || inMenu) return;

      closeMenu();
    };

    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, closeMenu]);

  // ---------------------------------------------------------------------------
  // Закрытие по Escape
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!open) return;

    const handler = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      closeMenu();
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, closeMenu]);

  // ---------------------------------------------------------------------------
  // Исполнители
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!showAssigneeMenu || supportUsers.length > 0) return;

    setLoadingUsers(true);

    usersApi.directory()
      .then((res) => {
        const staff = res.items.filter((user) =>
          user.roles?.some((role) =>
            ['admin', 'support_agent', 'support_manager', 'executor'].includes(role),
          ),
        );

        setSupportUsers(staff);
      })
      .catch(() =>
        toast({
          title: 'Ошибка',
          description: 'Не удалось загрузить пользователей',
          variant: 'destructive',
        }),
      )
      .finally(() => setLoadingUsers(false));
  }, [showAssigneeMenu, supportUsers.length, toast]);

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/tickets/${ticket.number}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({
        variant: 'success',
        title: 'Ссылка скопирована',
        description: ticket.number,
      });
    } catch {
      // fallback для старых браузеров
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        toast({ variant: 'success', title: 'Ссылка скопирована', description: ticket.number });
      } catch {
        toast({
          title: 'Не удалось скопировать',
          description: url,
          variant: 'destructive',
        });
      } finally {
        document.body.removeChild(ta);
      }
    }
    closeMenu();
  };

   const handleCopyTicket = () => {
    closeMenu();
    navigate(`/tickets/new?copy_from=${ticket.id}`, { state: { ticketOrigin: true } });
  };

  // ---------------------------------------------------------------------------
  // Архив
  // ---------------------------------------------------------------------------

  const handleArchive = async () => {
    setArchiving(true);

    try {
      await ticketsApi.archiveTicket(ticket.id);

      toast({ variant: 'success', title: 'Заявка архивирована' });

      setShowArchiveConfirm(false);
      closeMenu();

      onTicketUpdated?.();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error?.response?.status === 403 ? 'Нет прав' : 'Не удалось архивировать',
        variant: 'destructive',
      });
    } finally {
      setArchiving(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Статус
  // ---------------------------------------------------------------------------

  const handleStatusChange = async (status: string) => {
    setUpdatingStatus(true);

    try {
      await ticketsApi.updateTicketStatus(ticket.id, status as any);

      toast({
        variant: 'success',
        title: 'Статус обновлён',
        description: STATUS_MAP[status]?.label || status,
      });

      closeMenu();
      onTicketUpdated?.();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error?.response?.status === 403 ? 'Нет прав' : 'Не удалось обновить статус',
        variant: 'destructive',
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Исполнитель
  // ---------------------------------------------------------------------------

  const handleAssigneeChange = async (userId: string | null) => {
    setUpdatingAssignee(true);

    try {
      await ticketsApi.assignTicket(ticket.id, userId || '');

      toast({
        variant: 'success',
        title: userId ? 'Исполнитель назначен' : 'Исполнитель снят',
      });

      closeMenu();
      onTicketUpdated?.();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error?.response?.status === 403 ? 'Нет прав' : 'Не удалось назначить исполнителя',
        variant: 'destructive',
      });
    } finally {
      setUpdatingAssignee(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Доступные переходы
  // ---------------------------------------------------------------------------

  const getAvailableStatuses = (currentStatus: string): string[] => {
    const transitions: Record<string, string[]> = {
      new: ['pending_approval', 'canceled'],
      pending_approval: ['open', 'rejected'],
      open: ['in_progress'],
      in_progress: ['waiting', 'resolved'],
      waiting: ['in_progress'],
      resolved: ['closed'],
      closed: ['reopened'],
      reopened: ['open'],
      rejected: ['closed'],
    };

    return transitions[currentStatus] || [];
  };

  const availableStatuses = getAvailableStatuses(ticket.status);

  // ---------------------------------------------------------------------------
  // Open
  // ---------------------------------------------------------------------------

  const handleToggleMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (open) {
      closeMenu();
      return;
    }

    setShowAssigneeMenu(false);
    setOpen(true);
  };

  return {
    ref, buttonRef, open, handleToggleMenu, menuRef, menuStyle, handleCopyLink,
    handleCopyTicket, closeMenu, navigate, ticket, availableStatuses, updatingStatus,
    handleStatusChange, setShowAssigneeMenu, showAssigneeMenu, loadingUsers,
    updatingAssignee, handleAssigneeChange, supportUsers, setShowArchiveConfirm,
    showArchiveConfirm, archiving, handleArchive,
  };
}
