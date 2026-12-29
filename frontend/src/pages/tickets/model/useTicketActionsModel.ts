import { directories } from '@/entities/api/directories';
import { useTicketStatus } from '@/entities/ticket/queries';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ticketsApi } from '@/entities/api/client';
import { useIsMutating, useQueryClient } from '@tanstack/react-query';
import type { TicketListItem, SimpleUser } from '@/entities/types';
import { useToast } from '@/shared/ui/use-toast';
import { STATUS_MAP } from './config';

export function useTicketActionsModel({
  ticket,
}: {
  ticket: TicketListItem;
}) {

  const pending = useIsMutating({ mutationKey: ['tickets', 'change-status', ticket.id] }) > 0;
  const navigate = useNavigate();
  const client = useQueryClient();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);

  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [archiving, setArchiving] = useState(false);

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

    const MENU_W = Math.min(308, window.innerWidth - 16);
    const GAP = 8;
    const PAD = 8;

    // если меню уже в DOM — берём реальную высоту, иначе fallback
    const menuH = Math.min(menu?.scrollHeight ?? 320, window.innerHeight - PAD * 2);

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

    setMenuStyle({
      position: 'fixed',
      top,
      left,
      width: MENU_W,
      maxHeight: window.innerHeight - PAD * 2,
      zIndex: 2500,
    });
  }, []);

  useEffect(() => {
    if (!open) return;

    if (!showAssigneeMenu && document.activeElement === buttonRef.current) {
      menuRef.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus({preventScroll:true});
    }
    // 1) первичный расчёт
    recalcMenu();

    // 2) ещё раз после отрисовки (чтобы высота меню была реальная)
    const raf = requestAnimationFrame(() => recalcMenu());

    return () => cancelAnimationFrame(raf);
  }, [open, showAssigneeMenu, loadingUsers, recalcMenu]);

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
      buttonRef.current?.focus({preventScroll:true});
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

    directories.users()
      .then((res) => {
        const staff = res.items.filter((user) =>
          (user.roles ?? [user.role]).some((role) =>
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

  const statusMutation = useTicketStatus(ticket.id);
  const handleStatusChange = async (status: string) => {
    setUpdatingStatus(true);

    try {
      await statusMutation.mutateAsync({
        id: ticket.id, number: ticket.number, previous: ticket.status, status,
      });

      toast({
        variant: 'success',
        title: 'Статус обновлён',
        description: STATUS_MAP[status]?.label || status,
      });

      closeMenu();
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
      await ticketsApi.assignTicket(ticket.id, userId);
      void client.invalidateQueries({queryKey:['tickets','rows']});

      toast({
        variant: 'success',
        title: userId ? 'Исполнитель назначен' : 'Исполнитель снят',
      });

      closeMenu();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error?.response?.status === 403 ? 'Нет прав' : userId ? 'Не удалось назначить исполнителя' : 'Не удалось снять исполнителя',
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
      canceled: ['reopened'],
      reopened: ['open', 'pending_approval'],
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
    ref, buttonRef, open, handleToggleMenu, menuRef, menuStyle,
    handleCopyTicket, closeMenu, navigate, ticket, availableStatuses, updatingStatus: updatingStatus || pending,
    handleStatusChange, setShowAssigneeMenu, showAssigneeMenu, loadingUsers,
    updatingAssignee, handleAssigneeChange, supportUsers, setShowArchiveConfirm,
    showArchiveConfirm, archiving, handleArchive,
  };
}
