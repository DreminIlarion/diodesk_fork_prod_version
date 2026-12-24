import { queryOptions } from '@tanstack/react-query';
import { collectPages } from '@/shared/lib/pagination';
import { queryClient } from '@/shared/lib/queryClient';
import { usersApi, projectsApi, counterpartiesApi, ticketsApi } from './client';

export const staffDirectory = queryOptions({
  queryKey: ['users', 'directory'],
  queryFn: ({ signal }) => usersApi.directory(signal),
  staleTime: 180_000,
});

export const companyDirectory = queryOptions({
  queryKey: ['counterparties', 'directory'],
  queryFn: ({ signal }) => collectPages((page, size) =>
    counterpartiesApi.getAll(page, size, undefined, signal)),
});

export const projectDirectory = queryOptions({
  queryKey: ['projects', 'directory'],
  queryFn: ({ signal }) => collectPages((page, size) =>
    projectsApi.getAll(page, size, undefined, signal)),
});

export const myProjectDirectory = (accountId?: string, role: 'owner' | 'all' | 'member' = 'all') => ({
  queryKey: ['projects', 'mine', accountId, role, 'all-pages'],
  queryFn: ({ signal }: { signal: AbortSignal }) => collectPages((page, size) =>
    projectsApi.getMyProjects(role, page, size, signal)),
});

export const companyDetail = (id: string) => queryOptions({
  queryKey: ['counterparties', 'detail', id],
  queryFn: () => counterpartiesApi.getById(id),
});

export const projectDetail = (id: string) => queryOptions({
  queryKey: ['projects', 'detail', id],
  queryFn: () => projectsApi.getById(id),
});

export const ticketDirectory = queryOptions({
  queryKey: ['tickets', 'directory'],
  queryFn: ({ signal }) => collectPages((page, size) =>
    ticketsApi.getAll(page, size, undefined, signal)),
});

export const directories = {
  tickets: () => queryClient.fetchQuery(ticketDirectory),
  users: () => queryClient.fetchQuery(staffDirectory),
  companies: () => queryClient.fetchQuery(companyDirectory),
  projects: () => queryClient.fetchQuery(projectDirectory),
  company: (id: string) => queryClient.fetchQuery(companyDetail(id)),
  project: (id: string) => queryClient.fetchQuery(projectDetail(id)),
};
