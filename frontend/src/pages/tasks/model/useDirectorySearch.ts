import { directories } from '@/entities/api/directories';
import { useMemo } from 'react';
import { taskStaff } from '@/entities/session/model/taskAccess';
import { projectsApi } from '@/entities/api/client';
import type { PaginatedResponse } from '@/entities/types';

// These endpoints cannot search project keys or user emails. Reuse the
// complete directory during this form's lifetime, including while typing.
function searchable<T>(
  load: ((page: number, size: number) => Promise<PaginatedResponse<T>>) | null,
  all: () => Promise<{ items: T[] }>,
  fields: (item: T) => Array<string | undefined | null>,
) {
  let directory: Promise<{ items: T[] }> | undefined;
  return async (query: string, page: number) => {
    const term = query.trim().toLowerCase();
    if (load && !term && !directory) return load(page, 20);
    directory ??= all().catch(error => {
      directory = undefined;
      throw error;
    });
    const { items } = await directory;
    const matches = items.filter(item => !term || fields(item).some(value => value?.toLowerCase().includes(term)));
    return { items: matches.slice((page - 1) * 20, page * 20), has_next: matches.length > page * 20 };
  };
}

export function useDirectorySearch() {
  return useMemo(() => ({
    projects: searchable(projectsApi.getAll, directories.projects, project => [project.name, project.key]),
    users: searchable(null, async () => ({items: (await directories.users()).items.filter(taskStaff)}), user => [user.full_name, user.username, user.email]),
  }), []);
}
