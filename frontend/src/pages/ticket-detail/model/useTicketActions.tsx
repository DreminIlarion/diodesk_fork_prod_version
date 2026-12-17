import { useState, useEffect, useCallback, useMemo } from 'react';
import { Image, File } from 'lucide-react';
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
  activeTab, setImagePreviews, setPreviewErrors,
  ticketNumber, loadTicketByNumber, setPreviewFile, project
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

  const handleStatusChange = useCallback(async (s: string) => {
    if (!ticket || updatingStatus || !availableStatuses.includes(s)) return;

    setUpdatingStatus(true);

    try {
      const updated = await ticketsApi.updateTicketStatus(ticket.id, s as any);

      setTicket({ ...ticket, ...updated, history: ticket.history });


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
  }, [availableStatuses, updatingStatus, ticket, toast]);

  const handleAssign = useCallback(async (aid: string | null) => {
    if (!ticket) return;
    setUpdatingAssignee(true);
    try {
      const updated = await ticketsApi.assignTicket(ticket.id, aid || '');
      setTicket({ ...ticket, ...updated, history: ticket.history });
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
      toast({ title: 'Ошибка', variant: 'destructive' });
    } finally {
      setUpdatingAssignee(false);
    }
  }, [ticket, supportUsers, loadActorNames, toast]);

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
        finalDesc = finalDesc.replaceAll(`![image](local:${blockId})`, `![image](media://${attachmentId})`);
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

  /* ═══════════════════════════════════════════════════════════════════
     EFFECTS
     ═══════════════════════════════════════════════════════════════════ */

  useEffect(() => {
    if (activeTab !== 'details' || !ticket?.attachments) return;
    const ac = new AbortController();
    const urls: Record<string, string> = {};
    const errors: Record<string, string> = {};
    setImagePreviews({});
    setPreviewErrors({});
    (async () => {
      const imgs = ticket.attachments.filter(f => f.mime_type.startsWith('image/'));
      for (let i = 0; i < imgs.length; i += 3) {
        if (ac.signal.aborted) break;
        const batch = imgs.slice(i, i + 3);
        await Promise.all(batch.map(async file => {
          try {
            const blob = await attachmentsApi.getImageBlob(file.id, ac.signal);
            if (!ac.signal.aborted) urls[file.id] = URL.createObjectURL(blob);
          } catch (err) {
            errors[file.id] = err instanceof Error && err.message === 'IMAGE_MISSING'
              ? 'Изображение не найдено в хранилище' : 'Не удалось загрузить изображение';
          }
        }));
        if (ac.signal.aborted) return;
        setImagePreviews({ ...urls });
        setPreviewErrors({ ...errors });
      }
    })();
    return () => {
      ac.abort();
      Object.values(urls).forEach(url => URL.revokeObjectURL(url));
    };
  }, [activeTab, ticket?.attachments, setImagePreviews, setPreviewErrors]);

  useEffect(() => { if (ticketNumber) loadTicketByNumber(ticketNumber); }, [ticketNumber, loadTicketByNumber]);

  const openPreview = useCallback((f: any) => setPreviewFile(f), []);
  const closePreview = useCallback(() => setPreviewFile(null), []);
  const formatFileSize = useCallback((b: number) => b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`, []);
  const getFileIcon = useCallback((m: string) => m.startsWith('image/') ? <Image className="w-6 h-6" /> : <File className="w-6 h-6" />, []);

  const getStatusColor = useCallback((s: string) => {
    const map: Record<string, string> = {
      'new': 'status-new',
      'pending_approval': 'status-agreement',
      'open': 'status-open',
      'in_progress': 'status-progress',
      'waiting': 'status-waiting',
      'resolved': 'status-resolved',
      'closed': 'status-closed',
      'reopened': 'status-reopened',
      'rejected': 'status-rejected',
      'canceled': 'status-closed',
    };
    return map[s] || 'status-closed';
  }, []);

  const getPriorityColor = useCallback((p: string) => {
    const map: Record<string, string> = {
      'low': 'priority-low', 'medium': 'priority-medium',
      'high': 'priority-high', 'critical': 'priority-critical',
    };
    return map[p] || 'priority-medium';
  }, []);

  const getTypeColor = useCallback((t: string) => {
    const map: Record<string, string> = {
      'Инцидент': 'type-incident', 'Запрос на услугу': 'type-service', 'Консультация': 'type-consultation',
      'Жалоба': 'type-complaint', 'Задача': 'type-task', 'Проблема': 'type-problem',
      'Запрос на изменение': 'type-change', 'Улучшение': 'type-improvement', 'Прочее': 'type-other',
    };
    return map[t] || 'type-other';
  }, []);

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
    handleDownload, handleReactionUpdated, openPreview, getFileIcon, formatFileSize,
    getStatusColor, getTypeColor, getPriorityColor, ticketStage, STAGE_STATUS_DOT,
    STAGE_STATUS_LABELS, closePreview, handleStatusChange, handleAssign, handleSaveEdit,
    handleArchive,
  };
}
