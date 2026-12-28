import { refreshTicketCollections, updateTicketNames } from '@/entities/ticket/cache';
import { queryClient } from '@/shared/lib/queryClient';
export { queryClient };
import api from '@/entities/api/transport';
import { useAuthStore } from '@/entities/session/model/authStore';
import type { User, Counterparty } from '@/entities/types';

function scope(user: User | null) {
  return JSON.stringify([user?.id || user?.user_id, user?.counterparty_id,
    user?.role, [...(user?.roles ?? [])].sort()]);
}

useAuthStore.subscribe((state, previous) => {
  if (scope(state.user) !== scope(previous.user)) queryClient.clear();
});

// Existing forms still write through Axios. Invalidate only after successful writes.
api.interceptors.response.use(response => {
  const { method, url } = response.config;
  if (!method || !['post', 'put', 'patch', 'delete'].includes(method)) return response;
  const [, , , resource, id] = (url ?? '').split('?')[0].split('/');
  const action = url?.split('?')[0].split('/')[5];
  if (resource === 'users') {
    void queryClient.invalidateQueries({ queryKey: ['users', 'directory'] });
    void queryClient.invalidateQueries({ queryKey: ['counterparties', 'detail'],
      predicate: q => q.queryKey[3] === 'customers' });
  }
  if (resource === 'invitations' || resource === 'feedbacks') {
    void queryClient.invalidateQueries({ queryKey: [resource] });
  }
  if (resource === 'contracts') {
    void queryClient.invalidateQueries({ queryKey: ['contracts'] });
    void queryClient.invalidateQueries({ queryKey: ['counterparties', 'detail'],
      predicate: q => q.queryKey[3] === 'contracts' });
  }
  if (resource === 'counterparties') {
    if (!action || action === 'products') void queryClient.invalidateQueries({queryKey:['products','owners']});
    if (action === 'products' || action === 'contact-persons') {
      void queryClient.invalidateQueries(action === 'products'
        ? { queryKey: ['counterparties', 'detail', id, 'products'] }
        : { queryKey: ['counterparties', 'detail', id], exact: true });
      return response;
    }
    const edit = method === 'patch' && id && !action && response.data?.id === id;
    const previous = queryClient.getQueryData<Counterparty>(['counterparties', 'detail', id]);
    const sameParent = edit && previous && previous.parent_id === response.data.parent_id;
    if (edit) {
      const key = ['counterparties', 'directory'];
      const state = queryClient.getQueryState<{ items: Counterparty[] }>(key);
      if (state?.data && !state.isInvalidated && state.fetchStatus === 'idle') {
        queryClient.setQueryData(key, {
          ...state.data,
          items: state.data.items.map(item => item.id === id ? response.data : item),
        }, { updatedAt: state.dataUpdatedAt });
      } else {
        void queryClient.invalidateQueries({ queryKey: key });
      }
      queryClient.setQueryData(['counterparties', 'detail', id], response.data);
      if (response.data.name) updateTicketNames(queryClient, 'counterparty', id, response.data.name);
    }
    void queryClient.invalidateQueries({
      queryKey: ['counterparties'],
      predicate: q => !edit || q.queryKey[1] === 'list' ||
        (q.queryKey[3] === 'branches' && (!sameParent || q.queryKey[2] === response.data.parent_id)),
    });
    if (!edit) void queryClient.invalidateQueries({ queryKey: ['projects', 'list'] });
  }
  if (resource === 'projects') {
    if (action === 'members') {
      void queryClient.invalidateQueries({ queryKey: ['projects', 'mine'] });
      void queryClient.invalidateQueries({ queryKey: ['projects', 'dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['projects', 'members', id] });
    } else {
      void queryClient.invalidateQueries({
        queryKey: ['projects'],
        predicate: q => {
          const [, group, key] = q.queryKey;
          if (group === 'members' || group === 'progress') return false;
          return group !== 'detail' || key === id;
        },
        refetchType: action === 'stages' ? 'none' : 'active',
      });
    }
    if (id && !action && method === 'patch' && response.data?.name) {
      updateTicketNames(queryClient, 'project', id, response.data.name);
    }
    if (action === 'stages' || !action || action === 'members') {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  }
  if (resource === 'tickets' && id !== 'search' && id !== 'predict') {
    if (action === 'permanent') return response;
    if (action === 'comments' || action === 'messenger') {
      void queryClient.invalidateQueries({ queryKey: ['tickets', 'history', id] });
    } else if (action === 'status') {
      refreshTicketCollections(queryClient);
    } else {
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
    }
  }
  if (resource === 'tasks' && id !== 'kanban' && id !== 'search') {
    void queryClient.invalidateQueries({ queryKey: ['projects', 'progress'] });
    void queryClient.invalidateQueries({ queryKey: ['tasks', 'detail'] });
    void queryClient.invalidateQueries({ queryKey: ['tasks', 'stage'] });
    // A board move reconciles all its steps once, after the final response.
    if (!id || !queryClient.isMutating({
      mutationKey: ['tasks', 'move'],
      predicate: mutation => (mutation.state.variables as { task: { id: string } }).task.id === id,
    })) {
      void queryClient.invalidateQueries({ queryKey: ['tasks', 'board'] });
    }
  }
  return response;
});
