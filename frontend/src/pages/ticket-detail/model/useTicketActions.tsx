import { useQueryClient } from '@tanstack/react-query';
import { useTicketStatus } from '@/entities/ticket/queries';
import { useState, useCallback, useMemo } from 'react';
import { ticketsApi } from '@/entities/api/client';
import { attachmentsApi } from '@/entities/api/attachments';
import { serializeBlocks, deserializeToBlocks, type DescriptionBlock } from '@/features/ticket-editor/TicketEditor';
import type { useTicketData } from './useTicketData';
import { STATUS_LABELS } from './config';

export function useTicketActions({
  setReplyingTo, setReplyText, setNormalizedComments, setDownloadingId, toast,
  availableStatuses, updatingStatus, ticket, setUpdatingStatus, setTicket,
  setUpdatingAssignee, supportUsers, setActorNames, loadActorNames,
  setShowAssigneeModal, setSearchUser, setArchiving, setShowArchiveConfirm,
  setEditTitle, setEditDescBlocks, setEditPriority, setEditTags, setShowEditModal,
  setSavingEdit, editDescBlocks, editTitle, editPriority, editTags,
  project
}: ReturnType<typeof useTicketData>) {

  const handleReply = useCallback((cid: string) => {
    setReplyingTo(p => p === cid ? null : cid);
    setReplyText('');
  }, []);

  const handleReactionUpdated = useCallback((cid: string, r: any) => {
    setNormalizedComments(prev => {
      const nb = new Map(prev.byId);
      const ex = nb.get(cid);
      if (ex) nb.set(cid, { ...ex, ...r });
      return { ...prev, byId: nb };
    });
  }, []);

  const handleDownload = useCallback(async (aid: string) => {
    setDownloadingId(aid);
    try { await attachmentsApi.downloadAttachment(aid); }
    catch { toast({ title: 'Ошибка', variant: 'destructive' }); }
    finally { setDownloadingId(null); }
  }, [toast]);

  const { mutateAsync: changeStatus } = useTicketStatus(ticket?.id);
  const handleStatusChange = useCallback(async (s: string, reason?: string) => {
    if (!ticket || updatingStatus || !availableStatuses.includes(s)) return;

    setUpdatingStatus(true);

    try {
      const updated = await changeStatus({
        id: ticket.id, number: ticket.number, previous: ticket.status, status: s, reason,
      });

      setTicket(current => current?.id === ticket.id ? { ...current, ...updated, history: current.history } : current);


      toast({
        title: 'Статус изменён',
        description: `Новый статус: ${STATUS_LABELS[s] || s}`,
      });
    } catch (e: any) {
      toast({
        title: 'Ошибка',
        description:
          e.response?.status === 403
            ? 'Нет прав для изменения статуса'
            : 'Не удалось изменить статус',
        variant: 'destructive',
      });
    } finally {
      setUpdatingStatus(false);
    }
  }, [availableStatuses, updatingStatus, ticket, toast, changeStatus, setTicket]);

  const cache=useQueryClient();
  const handleAssign = useCallback(async (aid: string | null) => {
    if (!ticket) return;
    setUpdatingAssignee(true);
    try {
      const updated = await ticketsApi.assignTicket(ticket.id, aid);
      setTicket({ ...ticket, ...updated, history: ticket.history });
      void cache.invalidateQueries({queryKey:['tickets','detail',ticket.number]});
      void cache.invalidateQueries({queryKey:['tickets','directory']});
      if (aid) {
        const found = supportUsers.find(u => u.id === aid);
        if (found) {
          setActorNames(prev => new Map(prev).set(aid, found.full_name || found.username || found.email));
        } else {
          await loadActorNames(updated);
        }
      }
      setShowAssigneeModal(false);
      setSearchUser('');
      toast({ title: 'Успешно', description: aid ? 'Исполнитель назначен' : 'Исполнитель снят' });
    } catch {
      toast({ title: aid ? 'Не удалось назначить исполнителя' : 'Не удалось снять исполнителя', variant: 'destructive' });
    } finally {
      setUpdatingAssignee(false);
    }
  }, [cache, ticket, supportUsers, loadActorNames, toast]);

  const handleArchive = useCallback(async () => {
    if (!ticket) return;
    setArchiving(true);
    try {
      const archived = await ticketsApi.archiveTicket(ticket.id);
      setTicket({ ...ticket, ...archived, history: ticket.history });
      toast({ title: 'Архивировано' });
      setShowArchiveConfirm(false);
    } catch (e: any) {
      toast({ title: 'Ошибка', description: e?.response?.status === 403 ? 'Нет прав' : 'Ошибка', variant: 'destructive' });
    } finally {
      setArchiving(false);
    }
  }, [ticket, toast]);

  const [editStageId, setEditStageId] = useState('');
  const openEditModal = useCallback(() => {
    if (!ticket) return;
    setEditStageId(ticket.stage_id ?? '');
    setEditTitle(ticket.title);
    setEditDescBlocks(deserializeToBlocks(ticket.description || ''));
    setEditPriority(ticket.priority);
    setEditTags(ticket.tags?.map(t => ({ name: t.name, color: t.color || '#64748b' })) || []);
    setShowEditModal(true);
  }, [ticket]);

  const handleSaveEdit = useCallback(async () => {
    if (!ticket) return;
    setSavingEdit(true);
    try {
      const imageBlocks = editDescBlocks.filter(
        (b): b is Extract<DescriptionBlock, { type: 'image' }> => b.type === 'image'
      );
      const newImageBlocks = imageBlocks.filter((b) => !b.attachmentId && b.localFile);
      const brokenBlocks = imageBlocks.filter((b) => !b.attachmentId && !b.localFile);
      if (brokenBlocks.length > 0) {
        toast({ title: 'Ошибка', description: `${brokenBlocks.length} изображение(й) потеряло связь с файлом.`, variant: 'destructive' });
        setSavingEdit(false);
        return;
      }
      const uploadMap: Record<string, string> = {};
      const failedUploads: string[] = [];
      for (const block of newImageBlocks) {
        try {
          const att = await attachmentsApi.uploadAttachment(block.localFile!, 'ticket', ticket.id);
          uploadMap[block.id] = att.id;
        } catch { failedUploads.push(block.id); }
      }
      if (failedUploads.length > 0) {
        toast({ title: 'Ошибка загрузки', description: `Не удалось загрузить ${failedUploads.length} изображение(й).`, variant: 'destructive' });
        setSavingEdit(false);
        return;
      }
      let finalDesc = serializeBlocks(editDescBlocks);
      for (const [blockId, attachmentId] of Object.entries(uploadMap)) {
        finalDesc = finalDesc.split(`![image](local:${blockId})`).join(`![image](media://${attachmentId})`);
      }
      if (/!\[image\]\(local:[^)]+\)/.test(finalDesc)) {
        toast({ title: 'Ошибка', description: 'В описании остались незагруженные изображения.', variant: 'destructive' });
        setSavingEdit(false);
        return;
      }
      const updated = await ticketsApi.update(ticket.id, {
        title: editTitle.trim(),
        description: finalDesc,
        priority: editPriority as any,
        tags: editTags,
        ...(editStageId && editStageId !== ticket.stage_id ? { stage_id: editStageId } : {}),
      });
      setTicket({ ...ticket, ...updated, history: ticket.history });
      setShowEditModal(false);
      toast({ title: 'Сохранено' });
    } catch (e: any) {
      toast({ title: 'Ошибка', description: e?.message || 'Не удалось сохранить', variant: 'destructive' });
    } finally {
      setSavingEdit(false);
    }
  }, [ticket, editTitle, editDescBlocks, editPriority, editTags, editStageId, toast]);

  /* ═══════════════════════════════════════════════════════════════════
     FEEDBACK SUBMIT
     ═══════════════════════════════════════════════════════════════════ */

  const formatDate = useCallback((d: string) => {
    if (!d) return '—';
    const date = new Date(d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const compareDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffDays = Math.floor((today.getTime() - compareDate.getTime()) / 86400000);
    if (diffDays === 0) return `Сегодня, ${date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return `${diffDays} дн. назад`;
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  }, []);

  const canEdit = ['new', 'pending_approval', 'open', 'reopened'].includes(ticket?.status || '');

    /* ═══════════════════════════════════════════════════════════════════
     ЭТАП ЗАЯВКИ
     ═══════════════════════════════════════════════════════════════════ */

  const ticketStageId = ticket?.stage_id;

  const ticketStage = useMemo(() => {
    if (!ticketStageId || !project?.stages) return null;
    return project.stages.find(s => s.id === ticketStageId) ?? null;
  }, [ticketStageId, project?.stages]);

  const STAGE_STATUS_LABELS: Record<string, string> = {
    planned: 'Запланирован',
    active: 'В работе',
    on_hold: 'На паузе',
    completed: 'Завершён',
    skipped: 'Пропущен',
  };

  const STAGE_STATUS_DOT: Record<string, string> = {
    planned: 'bg-slate-400',
    active: 'bg-blue-500',
    on_hold: 'bg-amber-500',
    completed: 'bg-emerald-500',
    skipped: 'bg-neutral-500',
  };

  return {
    formatDate, canEdit, editStageId, setEditStageId, openEditModal, handleReply,
    handleDownload, handleReactionUpdated,
    ticketStage, STAGE_STATUS_DOT,
    STAGE_STATUS_LABELS, handleStatusChange, handleAssign, handleSaveEdit,
    handleArchive,
  };
}
