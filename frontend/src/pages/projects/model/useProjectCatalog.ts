import { companyDirectory, myProjectDirectory } from '@/entities/api/directories';
import { useQueries, useQuery } from '@tanstack/react-query';
import { projectsApi } from '@/entities/api/client';
import { STATUS_OPTIONS } from './config';
import type { ProjectRole, ProjectStatus } from './types';

const size = 20;

type Filters = {
  page: number;
  customer: boolean;
  accountId?: string;
  projectRole: ProjectRole;
  statusFilters: ProjectStatus[];
  counterpartyFilter: string;
  search: string;
};

function useStaffCatalog(page: number, filters: Parameters<typeof projectsApi.getAll>[2], enabled: boolean) {
  return useQuery({
    queryKey: ['projects', 'list', page, filters],
    queryFn: ({ signal }) => projectsApi.getAll(page, size, filters, signal),
    enabled,
  });
}

function useStats(first: ReturnType<typeof useStaffCatalog>['data']) {
  // Never infer global totals from a filtered or incomplete page.
  const complete = first && first.total_pages <= 1 && first.items.length === first.total_items;
  const counts = useQueries({
    queries: STATUS_OPTIONS.map(({ value }) => ({
      queryKey: ['projects', 'count', value],
      enabled: !!first && !complete,
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        (await projectsApi.getAll(1, 1, { statuses: [value] }, signal)).total_items,
    })),
  });
  const stats: Partial<Record<ProjectStatus | 'total', number>> = { total: first?.total_items };
  STATUS_OPTIONS.forEach(({ value }, i) => {
    stats[value] = complete
      ? first.items.filter(project => project.status === value).length
      : counts[i].data;
  });
  return stats;
}

function useCustomerCatalog({ customer, accountId, projectRole, search, statusFilters, page }: Filters) {
  const query = search.trim().toLowerCase();
  const local = !!query || !!statusFilters.length || projectRole === 'member';
  const role = projectRole === 'owner' ? 'owner' : 'all';
  const directory = myProjectDirectory(accountId, role);
  return useQuery({
    enabled: customer,
    queryKey: local ? directory.queryKey : ['projects', 'mine', accountId, role, page],
    queryFn: async ({ signal }) => {
      if (!local) return projectsApi.getMyProjects(role, page, size, signal);
      const all = await directory.queryFn({ signal });
      return { ...all, total_pages: Math.ceil(all.total_items / size) };
    },
    select: data => {
      if (!local) return data;
      const matches = data.items.filter(project =>
        (projectRole !== 'member' || project.owner_id !== accountId) &&
        (!statusFilters.length || statusFilters.includes(project.status)) &&
        (!query || [project.name, project.key].some(value => value?.toLowerCase().includes(query)))
      );
      return {
        items: matches.slice((page - 1) * size, page * size),
        total_items: matches.length,
        total_pages: Math.max(1, Math.ceil(matches.length / size)),
      };
    },
  });
}

export function useProjectCatalog(options: Filters) {
  const { customer, page, counterpartyFilter, statusFilters, search } = options;
  const filters = {
    counterparty_id: counterpartyFilter || undefined,
    statuses: statusFilters.length ? [...statusFilters].sort() : undefined,
    q: search || undefined,
  };
  const filtered = !!(filters.counterparty_id || filters.statuses || filters.q);
  const first = useStaffCatalog(1, {}, !customer);
  const separate = filtered || page !== 1;
  const staff = useStaffCatalog(page, filters, !customer && separate);
  const mine = useCustomerCatalog(options);
  const list = customer ? mine : separate ? staff : first;
  const stats = useStats(customer ? undefined : first.data);
  const companies = useQuery({
    ...companyDirectory,
    enabled: !customer,
    select: data => data.items.map(({ id, name }) => ({ id, name })),
  });

  return {
    projects: list.data?.items ?? [],
    totalPages: list.data?.total_pages || 1,
    totalItems: list.data?.total_items ?? 0,
    loading: list.isPending,
    failed: list.isError && !list.data,
    refetch: list.refetch,
    stats,
    counterparties: companies.data ?? [],
  };
}
