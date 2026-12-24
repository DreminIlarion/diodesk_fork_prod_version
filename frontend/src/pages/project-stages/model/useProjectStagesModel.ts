import { toast } from '@/shared/ui/use-toast';
import { VIEWS } from './config';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { projectsApi, usersApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { Project, ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type ViewType, type Screen, type StagePayload,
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
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const stageId = params.get('stage_id');
  const view: ViewType = VIEWS.find(item => item.id === params.get('view'))?.id ?? 'plan';
  const screen: Screen = stageId ? {type:'detail', stageId} :
    params.has('create') ? {type:'create'} : {type:'list'};

  function updateParams(changes: Record<string,string>, replace = true) {
    const next = new URLSearchParams(params);
    for (const [key,value] of Object.entries(changes)) {
      if (value) next.set(key,value);
      else next.delete(key);
    }
    const state = next.has('stage_id') || next.has('create')
      ? { ...location.state, stagesOrigin: !replace || location.state?.stagesOrigin }
      : { ...location.state, fromTask: undefined, fromTicket: undefined, stagesOrigin: undefined };
    setParams(next, {replace, state});
  }
  const setView = (value: ViewType) => updateParams({view:value === 'plan' ? '' : value});
  const [pendingDetails, setPendingDetails] = useState<ProjectStageResponse | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = !!stageId && editingId === stageId;
  const setEditing = (open:boolean, id = stageId) => setEditingId(open ? id ?? null : null);
  useEffect(() => { setEditingId(prev => prev === stageId ? prev : null); setDeletingStage(null); setPendingDetails(prev => prev?.id === stageId ? prev : null); }, [stageId, projectId]);
  const [deletingStage, setDeletingStage] = useState<ProjectStageResponse | null>(null);

  const push = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    toast({ title: message, variant: type === 'error' ? 'destructive' : type === 'info' ? 'default' : 'success' });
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
              avatar_url: u.avatar_url,
              full_name: u.full_name || u.username || u.email || 'Без имени',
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
    if (location.state?.stagesOrigin) navigate(-1);
    else updateParams({stage_id:'',create:''});
    setEditing(false);
  };

  const goDetail = (stage: ProjectStageResponse) => {
    updateParams({stage_id:stage.id,create:''}, screen.type !== 'list');
    setEditing(false);
  };

  const goCreate = () => {
    setEditing(false);
    updateParams({create:'1',stage_id:''},false);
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
      });

      const updatedStages = sortStages(response.stages ?? []);
      setStages(updatedStages);
      const created = updatedStages.find(item => !beforeIds.has(item.id) && item.name.trim() === payload.name);
      if (!created) {
        goList();
        push('Этап создан. Проверьте ответственного и критерии в списке этапов.', 'info');
        return;
      }

      // The create endpoint only accepts basic fields. Keep the saved ID on a partial failure.
      if (payload.responsible_id || payload.completion_criteria.length) {
        const details = { responsible_id: payload.responsible_id, completion_criteria: payload.completion_criteria };
        try {
          const saved = await projectsApi.updateStage(projectId, created.id, details);
          setStages(prev => prev.map(item => item.id === created.id ? saved : item));
        } catch {
          setPendingDetails({ ...created, ...details });
          goDetail(created);
          push('Этап создан, но дополнительные данные не сохранились. Повторите сохранение.', 'error');
          return;
        }
      }
      goDetail(created);
      push('Этап успешно создан', 'success');
    } catch (error) {
      console.error('Create stage:', error);
      push('Не удалось создать этап', 'error');
      throw error;
    } finally {
      setBusy(false);
    }
  };

  async function assignResponsible(responsibleId: string | null) {
    if (!projectId || !selectedStage || busy) return false;
    setBusy(true);
    try {
      const updated = await projectsApi.updateStage(projectId, selectedStage.id, { responsible_id: responsibleId });
      setStages(prev => prev.map(item => item.id === selectedStage.id ? updated : item));
      push(responsibleId ? 'Ответственный назначен' : 'Назначение снято', 'success');
      return true;
    } catch {
      push('Не удалось изменить ответственного. Повторите попытку.', 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }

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
      });

      if (payload.order !== stage.execution_order) {
        // Moving one stage must keep other parallel stages together.
        const byOrder = new Map<number, string[]>();
        for (const other of sortStages(stages)) {
          if (other.id === stage.id) continue;
          const ids = byOrder.get(other.execution_order) ?? [];
          ids.push(other.id);
          byOrder.set(other.execution_order, ids);
        }
        const groups = Array.from(byOrder.values());
        groups.splice(Math.max(0, payload.order - 1), 0, [stage.id]);
        await projectsApi.reorderStages(projectId, groups);
      }

      await loadProject();
      setEditing(false);
      setPendingDetails(null);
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
    deletingStage, deleteStage, assignResponsible, pendingDetails, setPendingDetails,
  };
}
