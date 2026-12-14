import { useCallback, useEffect, useRef, useState } from 'react';
import { tasksApi, usersApi, ticketsApi } from '@/entities/api/client';
import type { SimpleUser, CounterpartyCustomer } from '@/entities/types';
import { useToast } from '@/shared/ui/use-toast';
import { parentIdOf } from '../lib/taskHierarchy';
import { apiErr } from '../lib/taskUtils';
import type { TaskViewItem } from './types';

export function useTaskPage(id: string | undefined, loadUsers = true) {
  const [task, setTask] = useState<TaskViewItem | null>(null);
  const [error, setError] = useState('');
  const [umap, setUsers] = useState(new Map<string, SimpleUser | CounterpartyCustomer>());
  const request = useRef<AbortController | null>(null);
  const { toast } = useToast();

  const refresh = useCallback(async () => {
    if (!id) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setError('');
    try {
      const result = await tasksApi.getById(id, signal);
      if (signal.aborted) return;
      setTask({
        ...result,
        project_id: result.project_id ?? result.project?.id ?? null,
        ticket_id: result.ticket_id ?? result.source_ticket?.id ?? null,
        ticket_number: result.source_ticket?.number,
        ticket_title: result.source_ticket?.title,
        project_name: result.project?.name,
      });
      if (result.ticket_id && !result.source_ticket?.number) {
        ticketsApi.getById(result.ticket_id).then(ticket => {
          if (!signal.aborted) setTask(current => current && {
            ...current, ticket_number: ticket.number, ticket_title: ticket.title,
            project_id: current.project_id ?? ticket.project_id ?? null,
          });
        }).catch(() => { /* Keep the task accessible without ticket permissions. */ });
      }
      const parentId = parentIdOf(result);
      if (parentId) {
        tasksApi.getById(parentId, signal).then(parent => {
          if (!signal.aborted) setTask(current => current && { ...current, parentSummary: parent });
        }).catch(() => { /* Keep the parent link when its preview is unavailable. */ });
      }
    } catch (e) {
      if (!signal.aborted) setError(apiErr(e) || 'Проверьте ссылку и права доступа.');
    }
  }, [id]);

  useEffect(() => {
    window.scrollTo(0, 0);
    void refresh();
    return () => request.current?.abort();
  }, [refresh]);

  useEffect(() => {
    if (!loadUsers) return;
    let active = true;
    usersApi.directory().then(({ items }) => {
      if (active) setUsers(new Map(items.map(user => [user.id, user])));
    }).catch(() => {
      if (active) toast({ title: 'Не удалось загрузить список исполнителей', variant: 'destructive' });
    });
    return () => {
      active = false;
    };
  }, [loadUsers, toast]);

  return { task, error, refresh, umap };
}
