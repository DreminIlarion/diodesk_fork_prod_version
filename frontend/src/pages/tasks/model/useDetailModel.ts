import { taskStaff, canReviewTask } from '@/entities/session/model/taskAccess';
import { useState, useCallback, useEffect, useRef } from 'react';
import React from 'react';
import { tasksApi, projectsApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import type { TaskStatus, SimpleUser, CounterpartyCustomer } from '@/entities/types';
import { type TaskViewItem, type AttachmentPreviewItem, type DDOpt } from './types';
import { CM, ASSIGN_OK, EDIT_OK, TRANSITIONS, ST_LABEL } from './config';
import { getTaskTags, apiErr } from '../lib/taskUtils';
import { statusErr } from '../lib/helpers';

export function useDetailModel({
  task: t,
  umap,
  onArchived,
  onRefresh,
  onNeedAssign,
  onEdit,
  onNeedComplete,
  onNeedCreateSubtask,
}: {
  task: TaskViewItem;
  umap: Map<string, SimpleUser | CounterpartyCustomer>;
  onArchived: () => void;

  onNeedCreateSubtask: (t: TaskViewItem) => void;
  onRefresh: () => Promise<void>;
  onNeedAssign: (
    t: TaskViewItem,
    targetStatus: 'todo' | 'in_progress',
  ) => void;
  onEdit: (t: TaskViewItem) => void;
  onNeedComplete: (
    t: TaskViewItem,
    mode: 'status_done' | 'review_done',
  ) => void;

}) {
  const { toast } = useToast();
  const { user } = useAuthStore();

  const [showArchive, setShowArchive] = useState(false);
  const [showSt, setShowSt] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [showRR, setShowRR] = useState(false);

  const assignSectionRef = useRef<HTMLElement | null>(null);
  const reviewSectionRef = useRef<HTMLElement | null>(null);

  const [busy, setBusy] = useState('');
  const [aId, setAId] = useState(t.assignee_id ?? '');
  const [rvId, setRvId] = useState('');
  const [previewItem, setPreviewItem] =
    useState<AttachmentPreviewItem | null>(null);

  const assignee = t.assignee_id
    ? umap.get(t.assignee_id)
    : null;

  const cm = CM[t.status];

  const users = Array.from(umap.values()).filter(taskStaff);

  const uOpts: DDOpt[] = users.map((u) => ({
    value: u.id,
    label:
      u.full_name ||
      u.username ||
      u.email,
    sublabel: u.email,
  }));

  const rvOpts: DDOpt[] = users.filter(canReviewTask)
    .filter((u) => u.id !== t.assignee_id && u.id !== user?.id)
    .map((u) => ({
      value: u.id,
      label: u.full_name || u.username || u.email,
      sublabel: u.email,
    }));

  const revealExpandedSection = useCallback((ref: React.RefObject<HTMLElement | null>) => {
    requestAnimationFrame(() => ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }, []);

  const canReview = t.status === 'to_review' && !!user?.id && user.id === t.reviewer_id;
  const canRR = ['in_progress', 'to_fix', 'to_test'].includes(t.status) &&
    (user?.id === t.assignee_id || user?.id === ('created_by' in t ? t.created_by : null) ||
      user?.roles?.some(r => ['admin', 'support_manager', 'support_agent'].includes(r)));

  const canAssign =
    ASSIGN_OK.has(t.status) &&
    users.length > 0;

  const canEdit = EDIT_OK.has(t.status);

  const allowed = TRANSITIONS[t.status].filter(next =>
    next !== 'to_review' && !(t.status === 'to_review' && ['done', 'to_fix', 'to_test'].includes(next))
  );

  const ticketNo = t.ticket_number?.trim();
  const ticketPath = ticketNo ? `/tickets/${encodeURIComponent(ticketNo)}` : null;
  const [projectName, setProjectName] = useState(t.project_name);

  const tags = getTaskTags(t);

  const attachments = Array.isArray(
    t.attachments,
  )
    ? t.attachments
    : [];

  useEffect(() => {
    if (!showSt && !showArchive) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowSt(false);
        setShowArchive(false);
      }
    }
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [showSt, showArchive]);

  const [stageName, setStageName] = useState<string | null>(null);

  useEffect(() => {
    if (!t.project_id || (!t.stage_id && t.project_name)) { setStageName(null); return; }
    let cancelled = false;
    projectsApi.getById(t.project_id)
      .then(proj => {
        if (cancelled) return;
        setProjectName(proj.name);
        const stage = (proj.stages ?? []).find(s => s.id === t.stage_id);
        setStageName(stage?.name ?? null);
      })
      .catch(() => { if (!cancelled) setStageName(null); });
    return () => { cancelled = true; };
  }, [t.stage_id, t.project_id, t.project_name]);



  const act = async (
    lbl: string,
    fn: () => Promise<any>,
    msg?: string,
  ) => {
    setBusy(lbl);

    try {
      await fn();

      if (msg) {
        toast({ title: msg });
      }

      if (lbl === 'arch') {
        onArchived();
        return;
      }
      setShowAssign(false);
      setShowRR(false);
      await onRefresh();
    } catch (e: any) {
      toast({
        title: 'Ошибка',
        description: apiErr(e),
        variant: 'destructive',
      });
    } finally {
      setBusy('');
    }
  };

  const chSt = async (s: TaskStatus) => {
    if (
      s === 'todo' &&
      t.status === 'backlog' &&
      !t.assignee_id
    ) {
      setShowSt(false);
      onNeedAssign(t, 'todo');
      return;
    }

    if (
      s === 'in_progress' &&
      !t.assignee_id
    ) {
      setShowSt(false);
      onNeedAssign(t, 'in_progress');
      return;
    }

    if (s === 'done') {
      setShowSt(false);
      onNeedComplete(t, 'status_done');
      return;
    }

    setShowSt(false);
    setBusy('st');

    try {
      await tasksApi.changeStatus(
        t.id,
        s,
      );

      toast({
        title: `Статус изменён: ${ST_LABEL[s]}`,
      });

      await onRefresh();
    } catch (e: any) {
      const m = statusErr(e, t, s);

      toast({
        title: m.title,
        description: m.description,
        variant: 'destructive',
      });
    } finally {
      setBusy('');
    }
  };



  return {
    t, cm, ticketPath, ticketNo, canEdit, onEdit,
    attachments, setPreviewItem, tags, onNeedCreateSubtask, stageName, projectName,
    assignee, umap, allowed, setShowSt, busy, showSt, chSt, canAssign, assignSectionRef,
    showAssign, setShowAssign, setShowRR, revealExpandedSection, aId, setAId, uOpts,
    act, canRR, users, reviewSectionRef, showRR, rvId, setRvId, rvOpts, canReview,
    onNeedComplete, setShowArchive, showArchive, previewItem,
  };
}
