import { Link } from 'react-router-dom';
import { Plus, FolderOpen } from 'lucide-react';

/* ═══ EMPTY STATE ═══ */
export function EmptyState({ hasFilters, search, isCustomer, canCreate }: {
  hasFilters: boolean; search: string; isCustomer: boolean; canCreate: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-color)] p-16 text-center">
      <div className="w-20 h-20 rounded-2xl bg-[var(--hover-1)] flex items-center justify-center mx-auto mb-6">
        <FolderOpen className="w-10 h-10 text-[var(--text-primary)]/20" />
      </div>
      <h3 className="text-2xl font-bold text-[var(--text-primary)] mb-3">Нет проектов</h3>
      <p className="text-base text-[var(--text-secondary)] mb-8 max-w-md mx-auto">
        {search
          ? 'По вашему запросу ничего не найдено. Попробуйте изменить поисковый запрос.'
          : isCustomer
            ? 'Вы пока не участвуете ни в одном проекте'
            : 'Создайте первый проект, чтобы начать работу'}
      </p>
      {canCreate && !hasFilters && (
        <Link to="/projects/new" className="btn-primary inline-flex items-center gap-2 py-4 px-8 text-base font-semibold">
          <Plus size={18} /> Создать проект
        </Link>
      )}
    </div>
  );
}
