import { taskStaff } from '@/entities/session/model/taskAccess';
import { directories } from '@/entities/api/directories';
import { useDirectorySearch } from './useDirectorySearch';
import { useState, useCallback, useEffect, useRef } from 'react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Ticket } from 'lucide-react';
import { tasksApi, ticketsApi, usersApi } from '@/entities/api/client';
import { attachmentsApi } from '@/entities/api/attachments';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import type { TaskStatus, TaskPriority, TaskCreateInput, TaskUpdateInput, TaskKanbanContext,
  SimpleUser } from '@/entities/types';
import { deserializeToBlocks, serializeBlocks, type DescriptionBlock } from '@/features/ticket-editor/TicketEditor';
import { type TaskViewItem, type TaskAttachment, type AttachmentPreviewItem } from './types';
import { toNumberOrNull, apiErr } from '../lib/taskUtils';
import { buildPendingFileKey, getAttachmentName } from '../lib/attachments';

export function useTaskEditorModel({ mode, task, initSt, initialStageId, parentTask, context, ticketLabel, onSaved }: {
  mode: 'create' | 'edit';
  task?: TaskViewItem | null;
  initSt?: TaskStatus;
  parentTask?: TaskViewItem | null;
  initialStageId?: string;
  context: TaskKanbanContext;
  ticketLabel?: string;
  onSaved: (id: string) => void;
}) {
  const { toast } = useToast();

  const [stageId, setStageId] = useState<string>(
    task?.stage_id ?? parentTask?.stage_id ?? initialStageId ?? ''
  );

  const navigate = useNavigate();
  const [baseTicket, setBaseTicket] = useState<any | null>(null);
  const [baseTicketCreator, setBaseTicketCreator] = useState<SimpleUser | null>(null);



  // ── ЭТАП ЗАЯВКИ (только для показа) ──
  const [ticketStageName, setTicketStageName] = useState<string>('');
  const [ticketStageOrder, setTicketStageOrder] = useState<number | null>(null);

  // ── ЭТАП ЗАДАЧИ (селект) ──
  const [projectStages, setProjectStages] = useState<any[]>([]);
  const [loadingStages, setLoadingStages] = useState(false);

  const requesterLabel =
    baseTicketCreator?.full_name ||
    baseTicketCreator?.username ||
    baseTicketCreator?.email ||
    (baseTicket?.created_by ? `ID: ${baseTicket.created_by}` : '');

  const [deleteAttachmentIntent, setDeleteAttachmentIntent] =
    useState<TaskAttachment | null>(null);

  const [deletingAttachmentId, setDeletingAttachmentId] =
    useState<string | null>(null);

  const [title, setTitle] = useState(
    task?.title ?? (parentTask ? `${parentTask.title} — ` : ''),
  );
  const [descriptionBlocks, setDescriptionBlocks] =
    useState<DescriptionBlock[]>(() =>
      deserializeToBlocks(
        task?.description ?? parentTask?.description ?? '',
      ),
    );
  const [pri, setPri] = useState<TaskPriority>(task?.priority ?? parentTask?.priority ?? 'medium');
  const [sp, setSp] = useState(task?.story_points != null ? String(task.story_points) : '');
  const [estimatedHours, setEstimatedHours] = useState(
    task?.estimated_hours != null ? String(toNumberOrNull(task.estimated_hours) ?? '') : '',
  );
  const [chosenStart,setPlannedStart] = useState<string | undefined>(mode==='edit' ? task?.planned_start ?? '' : undefined);
  const [dueDate, setDueDate] = useState(task?.due_date ?? parentTask?.due_date ?? '');
  const today=new Date().toLocaleDateString('sv-SE');
  const stageStart=projectStages.find(s=>s.id===stageId)?.planned_start || '';
  const proposed=stageStart>today?stageStart:today;
  const plannedStart=chosenStart ?? (dueDate && dueDate<proposed?'':proposed);

  const [assigneeId, setAssigneeId] = useState(task?.assignee_id ?? parentTask?.assignee_id ?? '');
  const [ticketId, setTicketId] = useState(
    task?.ticket_id ?? parentTask?.ticket_id ?? (context.type === 'ticket' ? context.ticket_id : ''),
  );
  const [projectId, setProjectId] = useState(
    task?.project_id ?? parentTask?.project_id ?? (context.type === 'project' ? context.project_id : ''),
  );
  const [todo, setTodo] = useState(initSt === 'todo' && !!assigneeId);
  const [saving, setSaving] = useState(false);

  const [files, setFiles] = useState<File[]>([]);
  const [localFileUrls, setLocalFileUrls] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragOver, setIsDragOver] = useState(false);

  const [previewItem, setPreviewItem] = useState<AttachmentPreviewItem | null>(null);
  const [existingAttachments, setExistingAttachments] =
    useState<TaskAttachment[]>(() =>
      Array.isArray(task?.attachments)
        ? task.attachments
        : [],
    );

  const sourceTicketId = context.type === 'ticket' ? context.ticket_id : undefined;

  function changeProject(next: string) {
    if (next === projectId) return;
    setProjectId(next);
    if (!sourceTicketId || mode === 'edit') setTicketId('');
    setStageId('');
  }

  useEffect(() => {
    if (!assigneeId && todo) setTodo(false);
  }, [assigneeId, todo]);

  useEffect(() => {
    let cancelled = false;
    if (!projectId) { setProjectStages([]); return; }
    setLoadingStages(true);
    directories.project(projectId)
      .then(proj => {
        if (cancelled) return;
        const sorted = [...(proj.stages ?? [])].sort(
          (a: any, b: any) => a.execution_order - b.execution_order,
        );
        setProjectStages(sorted);
      })
      .catch(() => { if (!cancelled) setProjectStages([]); })
      .finally(() => { if (!cancelled) setLoadingStages(false); });
    return () => { cancelled = true; };
  }, [projectId]);

  useEffect(() => {
    const next: Record<string, string> = {};
    files.forEach((file, index) => {
      next[buildPendingFileKey(file, index)] = URL.createObjectURL(file);
    });
    setLocalFileUrls(next);
    return () => {
      Object.values(next).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...selected].slice(0, 10));
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer.files || []);
    setFiles((prev) => [...prev, ...droppedFiles].slice(0, 10));
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const isAttachmentUsedInDescription = useCallback(
    (attachmentId: string) =>
      descriptionBlocks.some(
        (block) =>
          block.type === 'image' &&
          block.attachmentId === attachmentId,
      ),
    [descriptionBlocks],
  );

  const requestDeleteAttachment = (
    attachment: TaskAttachment,
  ) => {
    if (!attachment.id) return;

    if (
      isAttachmentUsedInDescription(
        attachment.id,
      )
    ) {
      toast({
        title: 'Файл используется в описании',
        description:
          'Сначала удалите изображение из описания задачи и сохраните изменения.',
        variant: 'destructive',
      });

      return;
    }

    setDeleteAttachmentIntent(
      attachment,
    );
  };

  const deleteExistingAttachment = async () => {
    const attachment = deleteAttachmentIntent;

    if (!attachment?.id) return;

    setDeletingAttachmentId(attachment.id);

    try {
      await attachmentsApi.deleteAttachment(
        attachment.id,
      );

      setExistingAttachments((prev) =>
        prev.filter(
          (item) =>
            item.id !== attachment.id,
        ),
      );

      setDeleteAttachmentIntent(null);

      toast({
        variant: 'success',
        title: 'Файл откреплён',
        description:
          getAttachmentName(attachment),
      });
    } catch (e: any) {
      toast({
        title: 'Не удалось открепить файл',
        description: apiErr(e),
        variant: 'destructive',
      });
    } finally {
      setDeletingAttachmentId(null);
    }
  };

  const directory = useDirectorySearch();
  const loadProjects = useCallback(async (q: string, p: number) => {
    const { items: f, has_next } = await directory.projects(q, p);
    return {
      items: f.map((x) => ({ value: x.id, label: x.name, sublabel: x.key, icon: <FolderOpen className="w-4 h-4 text-amber-400" /> })),
      hasNext: has_next,
    };
  }, [directory]);

  const { user } = useAuthStore();
  const currentUserId = user?.id;

  const loadUsers = useCallback(async (q: string, p: number) => {
    const { items: f, has_next } = await directory.users(q, p);

    // Сортировка: сначала я, потом остальные по алфавиту
    const sorted = [...f].sort((a, b) => {
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;
      const nameA = a.full_name || a.username || '';
      const nameB = b.full_name || b.username || '';
      return nameA.localeCompare(nameB, 'ru');
    });

    return {
      items: sorted.map((u) => ({
        value: u.id,
        label: u.full_name || u.username || u.email,
        sublabel: u.email,
        isMe: u.id === currentUserId,   // ← для бейджа "Вы"
      })),
      hasNext: has_next,
    };
  }, [currentUserId, directory]);

  const loadTickets = useCallback(async (q: string, p: number) => {
    const r = await ticketsApi.getAll(p, 20, {
      project_ids: projectId ? [projectId] : undefined,
      query: q || undefined,
    });
    return {
      items: r.items.map((t: any) => ({
        value: t.id,
        label: `${t.number} — ${t.title}`,
        icon: <Ticket className="w-4 h-4 text-[var(--text-primary)]/40" />,
      })),
      hasNext: r.has_next,
    };
  }, [projectId]);

  const uploadInlineImages = async (
    blocks: DescriptionBlock[],
    taskId: string,
  ): Promise<DescriptionBlock[]> => {
    const result: DescriptionBlock[] = [];

    for (const block of blocks) {
      if (
        block.type === 'image' &&
        block.localFile &&
        !block.attachmentId
      ) {
        const uploaded =
          await attachmentsApi.uploadAttachment(
            block.localFile,
            'task',
            taskId,
          );

        result.push({
          ...block,
          attachmentId: uploaded.id,
          localFile: undefined,
        });

        continue;
      }

      result.push(block);
    }

    return result;
  };

  // 1. Загрузка заявки
  useEffect(() => {
    if (mode !== 'create' || !sourceTicketId) return;

    let cancelled = false;

    (async () => {
      try {
        setBaseTicket(null);
        setBaseTicketCreator(null);
        setTicketStageName('');
        setTicketStageOrder(null);

        const ticket = await ticketsApi.getById(sourceTicketId);
        if (cancelled) return;

        setBaseTicket(ticket);

        if (!parentTask && (ticket as any).project_id) {
          setProjectId((ticket as any).project_id);
        }

        if (!parentTask && ticket.priority) {
          setPri(ticket.priority as TaskPriority);
        }

        // Автоподтягивание stage_id из заявки
        if (!parentTask && !initialStageId && (ticket as any).stage_id) {
          setStageId((ticket as any).stage_id);
        }

        if (ticket.created_by) {
          try {
            const u = await usersApi.getById(ticket.created_by);
            if (!cancelled) setBaseTicketCreator(u);
          } catch { }
        }
      } catch { }
    })();

    return () => {
      cancelled = true;
    };
  }, [mode, sourceTicketId, parentTask?.id, initialStageId]);

  // 2. Загрузка этапа по данным заявки
  useEffect(() => {
    let cancelled = false;

    const stageId = (baseTicket as any)?.stage_id as string | undefined;
    const projectId = (baseTicket as any)?.project_id as string | undefined;

    if (!stageId || !projectId) {
      setTicketStageName('');
      setTicketStageOrder(null);
      return;
    }

    (async () => {
      try {
        const proj = await directories.project(projectId);
        if (cancelled) return;

        const stage = (proj.stages ?? []).find((s) => s.id === stageId);
        if (stage) {
          setTicketStageName(stage.name);
          setTicketStageOrder(stage.execution_order);
        } else {
          setTicketStageName('');
          setTicketStageOrder(null);
        }
      } catch (e) {
        console.error('[STAGE] load failed:', e);
        if (!cancelled) {
          setTicketStageName('');
          setTicketStageOrder(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [baseTicket]);

  const submit = async () => {
    if (!title.trim() || saving) return;
    const plan = estimatedHours.trim().replace(',', '.');
    if (plan && (!/^\d+(?:\.\d+)?$/.test(plan) || !Number.isFinite(Number(plan)))) {
      toast({ title: 'Укажите план в часах, например 1,5', variant: 'destructive' });
      return;
    }

    if(plannedStart && dueDate && plannedStart>dueDate){
      toast({title:'Плановое начало позже срока выполнения',variant:'destructive'});
      return;
    }
    setSaving(true);

    try {
      if (assigneeId && (mode === 'create' || assigneeId !== task?.assignee_id)) {
        const {items} = await directories.users();
        if (!items.some(u=>u.id===assigneeId && taskStaff(u))) {
          toast({title:'Выберите действующего сотрудника или снимите назначение',variant:'destructive'});
          return;
        }
      }
      let taskId = task?.id;

      if (mode === 'create') {
        /*
         * Сначала создаём задачу.
         *
         * Inline-картинки ещё нельзя загрузить,
         * поскольку attachment требует taskId.
         */
        const initialDescription = serializeBlocks(
          descriptionBlocks.filter(
            (b) =>
              b.type !== 'image' ||
              !!b.attachmentId,
          ),
        );

        const payload: Record<string, any> = {
          title: title.trim(),
          priority: pri,
        };

        if (initialDescription.trim()) {
          payload.description = initialDescription;
        }

        if (projectId) payload.project_id = projectId;
        if (ticketId) payload.ticket_id = ticketId;
        if (stageId) payload.stage_id = stageId;
        if (sp) payload.story_points = Number(sp);

        if (plan) {
          payload.estimated_hours = Number(plan);
        }

        if (assigneeId) payload.assignee_id = assigneeId;
        if(plannedStart) payload.planned_start=plannedStart;
        if (dueDate) payload.due_date = dueDate;

        if (parentTask) {
          payload.parent_task_id = parentTask.id;
        }

        const created = await tasksApi.create(
          payload as TaskCreateInput,
        );

        taskId = created.id;

        /*
         * Теперь taskId существует:
         * загружаем картинки, вставленные непосредственно
         * в описание.
         */
        const preparedBlocks = await uploadInlineImages(
          descriptionBlocks,
          created.id,
        );

        const finalDescription =
          serializeBlocks(preparedBlocks);

        if (
          finalDescription !== initialDescription
        ) {
          await tasksApi.update(created.id, {
            description: finalDescription || null,
          } as TaskUpdateInput);
        }

        /*
         * Обычные вложения.
         */
        for (const file of files) {
          try {
            await attachmentsApi.uploadAttachment(
              file,
              'task',
              created.id,
            );
          } catch (err) {
            console.error(
              'File upload failed:',
              file.name,
              err,
            );
          }
        }

        if (todo) {
          await tasksApi.changeStatus(created.id, 'todo');
        }

        toast({
          variant: 'success',
          title: 'Задача создана',
          description: `${created.number} — ${created.title}`,
        });
      } else if (task) {
        /*
         * При редактировании ID уже известен,
         * поэтому картинки можно загрузить до update.
         */
        const preparedBlocks = await uploadInlineImages(
          descriptionBlocks,
          task.id,
        );

        const finalDescription =
          serializeBlocks(preparedBlocks);

        const payload: Record<string, any> = {};

        if (title.trim() !== task.title) {
          payload.title = title.trim();
        }

        if (
          finalDescription.trim() !==
          (task.description?.trim() ?? '')
        ) {
          payload.description =
            finalDescription.trim() || null;
        }

        if (pri !== task.priority) {
          payload.priority = pri;
        }

        const currentSP =
          task.story_points != null
            ? String(task.story_points)
            : '';

        if (sp !== currentSP) {
          payload.story_points = sp
            ? Number(sp)
            : null;
        }

        const currentEst =
          task.estimated_hours != null
            ? String(
              toNumberOrNull(
                task.estimated_hours,
              ) ?? '',
            )
            : '';

        if (plan !== currentEst) {
          payload.estimated_hours =
            plan
              ? Number(plan)
              : null;
        }

        if(plannedStart !== (task.planned_start ?? '')) payload.planned_start=plannedStart || null;
        if (dueDate !== (task.due_date ?? '')) {
          payload.due_date = dueDate || null;
        }

        if (
          assigneeId !==
          (task.assignee_id ?? '')
        ) {
          payload.assignee_id =
            assigneeId || null;
        }

                if (
          projectId !==
          (task.project_id ?? '')
        ) {
          payload.project_id =
            projectId || null;
        }

        if (
          stageId !==
          (task.stage_id ?? '')
        ) {
          payload.stage_id =
            stageId || null;
        }

        if (
          ticketId !==
          (task.ticket_id ?? '')
        ) {
          payload.ticket_id =
            ticketId || null;
        }

        if (Object.keys(payload).length > 0) {
          await tasksApi.update(
            task.id,
            payload as TaskUpdateInput,
          );
        }

        /*
         * Новые обычные вложения.
         */
        for (const file of files) {
          try {
            await attachmentsApi.uploadAttachment(
              file,
              'task',
              task.id,
            );
          } catch (err) {
            console.error(
              'File upload failed:',
              file.name,
              err,
            );
          }
        }

        toast({
          variant: 'success',
          title: 'Задача обновлена',
          description: `${task.number} — ${title.trim()}`,
        });
      }

      if (taskId) onSaved(taskId);
    } catch (e: any) {
      toast({
        title: 'Ошибка',
        description: parentTask && e.response?.status === 409
          ? 'Проверьте, что родительская задача ещё открыта и относится к тому же проекту.'
          : apiErr(e),
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const lockTicket = !!sourceTicketId && mode === 'create';

  return {
    saving, mode, title, setTitle, descriptionBlocks,
    setDescriptionBlocks, task, existingAttachments, setPreviewItem,
    requestDeleteAttachment, deletingAttachmentId, fileInputRef, handleDragOver,
    handleDragLeave, handleDrop, isDragOver, handleFileSelect, files, localFileUrls,
    removeFile, projectId, setProjectId: changeProject, loadProjects, navigate, stageId, setStageId,
    projectStages, loadingStages, lockTicket, ticketId, setTicketId, loadTickets,
    baseTicket, requesterLabel, ticketStageName, ticketStageOrder, ticketLabel, setPri,
    pri, setSp, sp, estimatedHours, setEstimatedHours, plannedStart, setPlannedStart, dueDate, setDueDate, assigneeId,
    setAssigneeId, loadUsers, setTodo, todo, submit, previewItem,
    deleteAttachmentIntent, setDeleteAttachmentIntent, deleteExistingAttachment,
  };
}
