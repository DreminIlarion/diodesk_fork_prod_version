import { useEntryState } from '@/shared/hooks/useEntryState';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { projectsApi, usersApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { Project, ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type ViewType, type Screen, type Toast, type StagePayload,
  type StageStatus } from './types';
import { sortStages } from '../lib/helpers';

export function useProjectStagesModel() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [project, setProject] = useState<Project | null>(null);
  const [stages, setStages] = useState<ProjectStageResponse[]>([]);
  const [users, setUsers] = useState<UsersMap>({});

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useEntryState<ViewType>('stage-view', 'table');
  const [params] = useSearchParams();
  const stageId = params.get('stage_id');
  const [screen, setScreen] = useEntryState<Screen>('project-stage', stageId ? {type:'detail',stageId} : {type:'list'});

  const [editing, setEditing] = useState(false);
  const [deletingStage, setDeletingStage] = useState<ProjectStageResponse | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    window.setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);

  const loadProject = useCallback(async () => {
    if (!projectId) return null;

    const data = await projectsApi.getById(projectId);
    setProject(data);
    setStages(sortStages(data.stages ?? []));
    return data;
  }, [projectId]);

  /* LOAD */
  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const data = await projectsApi.getById(projectId);
        if (!cancelled) {
          setProject(data);
          setStages(sortStages(data.stages ?? []));
        }
      } catch (error) {
        console.error('Failed to load project:', error);
        if (!cancelled) push('Не удалось загрузить проект', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => { cancelled = true; };
  }, [projectId, push]);

  /* LOAD USERS */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result: UsersMap = {};
        let page = 1;
        let totalPages = 1;

        do {
          const response = await usersApi.getAllUsers(page, 100);
          if (cancelled) return;

          response.items.forEach(u => {
            result[u.id] = {
              id: u.id,
              full_name: u.full_name || u.email || 'Без имени',
              email: u.email,
            };
          });

          totalPages = response.total_pages;
          page++;
        } while (page <= totalPages && !cancelled);

        if (!cancelled) setUsers(result);
      } catch (error) {
        console.error('Failed to load users:', error);
        if (!cancelled) push('Не удалось загрузить сотрудников', 'error');
      }
    };

    void load();
    return () => { cancelled = true; };
  }, [push]);

  const selectedStage = screen.type === 'detail'
    ? stages.find(s => s.id === screen.stageId) ?? null
    : null;

  const goList = () => {
    setScreen({ type: 'list' });
    setEditing(false);
  };

  const goDetail = (stage: ProjectStageResponse) => {
    setScreen({ type: 'detail', stageId: stage.id });
    setEditing(false);
  };

  const goCreate = () => {
    setEditing(false);
    setScreen({ type: 'create' });
  };

  /* CREATE */
  const createStage = async (payload: StagePayload) => {
    if (!projectId || busy) return;
    setBusy(true);

    try {
      const beforeIds = new Set(stages.map(s => s.id));

      const response = await projectsApi.createStage(projectId, {
        name: payload.name,
        description: payload.description ?? undefined,
        execution_order: payload.order,
        planned_start: payload.planned_start,
        planned_end: payload.planned_end,
        responsible_id: payload.responsible_id ?? undefined,
        completion_criteria: payload.completion_criteria,
      } as any);

      const updatedStages = sortStages(response.stages ?? []);
      setStages(updatedStages);

      const created = updatedStages.find(s => !beforeIds.has(s.id));

      if (created) goDetail(created);
      else goList();

      push('Этап успешно создан', 'success');
    } catch (error) {
      console.error('Create stage:', error);
      push('Не удалось создать этап', 'error');
      throw error;
    } finally {
      setBusy(false);
    }
  };

  /* UPDATE */
  const updateStage = async (payload: StagePayload) => {
    if (!projectId || !selectedStage || busy) return;
    setBusy(true);

    try {
      const stage = selectedStage;

      await projectsApi.updateStage(projectId, stage.id, {
        name: payload.name,
        description: payload.description,
        responsible_id: payload.responsible_id,
        completion_criteria: payload.completion_criteria,
        planned_start: payload.planned_start,
        planned_end: payload.planned_end,
      } as any);

      if (payload.order !== stage.execution_order) {
        const reordered = sortStages(stages).filter(s => s.id !== stage.id);
        const position = Math.max(0, Math.min(payload.order - 1, reordered.length));
        reordered.splice(position, 0, stage);

        // Бэк ждёт list[list[UUID]]: каждая группа = параллельные этапы.
        // Для последовательного порядка — по одному этапу в группе.
        const groups = reordered.map(s => [s.id]);

        await projectsApi.reorderStages(projectId, groups);
      }

      await loadProject();
      setEditing(false);
      push('Этап обновлён', 'success');
    } catch (error) {
      console.error('Update stage:', error);

      try { await loadProject(); } catch { /* Ошибка уже обрабатывается */ }

      push('Не удалось сохранить изменения', 'error');
      throw error;
    } finally {
      setBusy(false);
    }
  };

  /* DELETE */
  const deleteStage = async () => {
    if (!projectId || !deletingStage || busy) return;
    setBusy(true);

    try {
      await projectsApi.deleteStage(projectId, deletingStage.id);
      await loadProject();

      setDeletingStage(null);
      goList();

      push('Этап удалён', 'success');
    } catch (error) {
      console.error('Delete stage:', error);
      push('Не удалось удалить этап', 'error');
    } finally {
      setBusy(false);
    }
  };

  /* STATUS ACTIONS */
  const changeStatus = async (
    stageId: string,
    action: 'start' | 'pause' | 'resume' | 'complete' | 'skip',
  ) => {
    if (!projectId || busy) return;

    const stage = stages.find(s => s.id === stageId);
    if (!stage) return;

    const allowed =
      (action === 'start' && stage.status === 'planned') ||
      (action === 'pause' && stage.status === 'active') ||
      (action === 'resume' && stage.status === 'on_hold') ||
      (action === 'complete' && stage.status === 'active') ||
      (action === 'skip' && (stage.status === 'planned' || stage.status === 'on_hold'));

    if (!allowed) {
      push('Этот переход статуса недоступен', 'error');
      return;
    }

    setBusy(true);

    try {
      switch (action) {
        case 'start':
          await projectsApi.startStage(projectId, stageId);
          break;
        case 'pause':
          await projectsApi.pauseStage(projectId, stageId);
          break;
        case 'resume':
          await projectsApi.resumeStage(projectId, stageId);
          break;
        case 'complete':
          await projectsApi.completeStage(projectId, stageId);
          break;
        case 'skip':
          await projectsApi.skipStage(projectId, stageId);
          break;
      }

      await loadProject();

      const messages = {
        start: 'Этап запущен',
        pause: 'Этап приостановлен',
        resume: 'Этап возобновлён',
        complete: 'Этап завершён',
        skip: 'Этап пропущен',
      };

      push(messages[action], 'success');
    } catch (error) {
      console.error('Stage status action:', error);
      push('Не удалось изменить статус этапа', 'error');
      throw error;
    } finally {
      setBusy(false);
    }
  };

  /* KANBAN */
  const moveStage = async (stageId: string, status: StageStatus) => {
    const stage = stages.find(s => s.id === stageId);
    if (!stage || stage.status === status) return;

    if (status === 'active') {
      await changeStatus(stageId, stage.status === 'on_hold' ? 'resume' : 'start');
    } else if (status === 'on_hold') {
      await changeStatus(stageId, 'pause');
    } else if (status === 'completed') {
      await changeStatus(stageId, 'complete');
    } else if (status === 'skipped') {
      await changeStatus(stageId, 'skip');
    }
  };

  /* ASSIGNEES */
  const setAssignees = async (stageId: string, ids: string[]) => {
    if (!projectId) return;

    try {
      await projectsApi.setStageAssignees(projectId, stageId, [...new Set(ids)]);
      await loadProject();
      push('Исполнители обновлены', 'success');
    } catch (error) {
      console.error('Set assignees:', error);
      push('Не удалось сохранить исполнителей', 'error');
      throw error;
    }
  };

  return {
    loading, projectId, project, navigate, screen, view, goCreate, setView, stages,
    users, goDetail, moveStage, selectedStage, editing, busy, updateStage, setEditing,
    user, goList, setDeletingStage, changeStatus, setAssignees, createStage,
    deletingStage, deleteStage, toasts, setToasts,
  };
}
