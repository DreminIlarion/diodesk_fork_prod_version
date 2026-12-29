import { canViewTasks } from '@/entities/session/model/taskAccess';
import { staffDirectory } from '@/entities/api/directories';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/shared/ui/use-toast';
import { VIEWS } from './config';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { projectsApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { Project, ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type ViewType, type Screen, type StagePayload,
  type StageStatus } from './types';
import { sortStages } from '../lib/helpers';

export function useProjectStagesModel() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [busy, setBusy] = useState(false);
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const stageId = params.get('stage_id');
  const view: ViewType = VIEWS.find(item => item.id === params.get('view'))?.id ?? 'records';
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
  const setView = (value: ViewType) => updateParams({view:value});
  const [pendingDetails, setPendingDetails] = useState<ProjectStageResponse | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = !!stageId && editingId === stageId;
  const setEditing = (open:boolean, id = stageId) => setEditingId(open ? id ?? null : null);
  useEffect(() => { setEditingId(prev => prev === stageId ? prev : null); setDeletingStage(null); setPendingDetails(prev => prev?.id === stageId ? prev : null); }, [stageId, projectId]);
  const [deletingStage, setDeletingStage] = useState<ProjectStageResponse | null>(null);

  const push = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    toast({ title: message, variant: type === 'error' ? 'destructive' : type === 'info' ? 'default' : 'success' });
  }, []);

  const client = useQueryClient();
  const key = ['projects', 'detail', projectId];
  const detail = useQuery({
    queryKey: key, enabled: !!projectId, queryFn: () => projectsApi.getById(projectId!),
    refetchOnWindowFocus: !busy,
  });
  const project = detail.data;
  const loading = detail.isLoading;
  const loadProject = () => detail.refetch({ throwOnError: true });
  const directory = useQuery({
    ...staffDirectory, enabled:canViewTasks(user),
    select: data => {
      const result: UsersMap = {};
      for (const u of data.items) {
        result[u.id] = {
          id: u.id, avatar_url: u.avatar_url, email: u.email,
          full_name: u.full_name || u.username || u.email || 'Без имени',
        };
      }
      return result;
    },
  });
  const team = useQuery({
    queryKey:['projects','members',projectId],
    enabled:!!projectId && !!project && !canViewTasks(user),
    queryFn:()=>projectsApi.getMembers(projectId!),
    select:members=>{
      const result:UsersMap={};
      for(const m of members)if(m.is_active && m.display_name){
        result[m.user_id]={id:m.user_id,full_name:m.display_name,email:'',avatar_url:m.avatar_url};
      }
      return result;
    },
  });
  const users = (canViewTasks(user) ? directory.data : team.data) ?? {};
  useEffect(() => {
    if (detail.isError) push('Не удалось загрузить проект', 'error');
    if (directory.isError) push('Не удалось загрузить сотрудников', 'error');
  }, [detail.isError, directory.isError, push]);

  function saveStage(saved: ProjectStageResponse) {
    client.setQueryData<Project>(key, old => old && ({
      ...old, stages: old.stages?.map(item => item.id === saved.id ? saved : item),
    }));
  }
  const nextStatus = {
    plan: 'planned', start: 'active', pause: 'on_hold', resume: 'active', complete: 'completed', skip: 'skipped',
  } as const;
  const transition = useMutation({
    mutationKey: ['projects', 'stage-status', projectId],
    mutationFn: ({ id, action }: { id: string; action: keyof typeof nextStatus }) =>
      projectsApi.setStageStatus(projectId!,id,nextStatus[action]),
    onMutate: () => client.cancelQueries({ queryKey: key }),
    onSuccess: async updated => {
      if (updated?.id === projectId && Array.isArray(updated.stages)) client.setQueryData(key, updated);
      else await client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({queryKey:['projects'],predicate:q=>q.queryKey[1]!==key[1]});
    },
  });
  const assignment = useMutation({
    mutationKey: ['projects', 'stage-owner', projectId],
    mutationFn: ({ id, responsible_id }: { id: string; responsible_id: string | null }) =>
      projectsApi.updateStage(projectId!, id, { responsible_id }),
    onMutate: () => client.cancelQueries({ queryKey: key }),
    onSuccess: saveStage,
  });
  const stages = sortStages(project?.stages ?? []).map(stage => {
    if (transition.isPending && transition.variables.id === stage.id) {
      return { ...stage, status: nextStatus[transition.variables.action] };
    }
    if (assignment.isPending && assignment.variables.id === stage.id) {
      return { ...stage, responsible_id: assignment.variables.responsible_id };
    }
    return stage;
  });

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
      client.setQueryData(key, response);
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
          saveStage(saved);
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
      await assignment.mutateAsync({ id: selectedStage.id, responsible_id: responsibleId });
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
    action: 'plan' | 'start' | 'pause' | 'resume' | 'complete' | 'skip',
  ) => {
    if (!projectId || busy) return;

    const stage = stages.find(s => s.id === stageId);
    if (!stage) return;

    if (stage.status === nextStatus[action]) return;
    setBusy(true);

    try {
      await transition.mutateAsync({ id: stageId, action });

      const messages = {
        plan: 'Этап возвращён в план',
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

    if (status === 'planned') {
      await changeStatus(stageId, 'plan');
    } else if (status === 'active') {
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
    recordId: params.get('scope'), recordTab: params.get('type'),
    openRecords: (scope:string, type:string) => updateParams({view:'records',scope,type}),
    users, goDetail, moveStage, selectedStage, editing, busy, updateStage, setEditing,
    user, goList, setDeletingStage, changeStatus, setAssignees, createStage,
    deletingStage, deleteStage, assignResponsible, pendingDetails, setPendingDetails,
  };
}
