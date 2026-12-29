import { ActionButton } from '@/shared/ui/ActionButton';
import { Plus, FileText } from 'lucide-react';

/* ═══ EMPTY STATE ═══ */
export function EmptyState({ hasFilters, hasSearch, onCreateClick, onReset }: {
  onReset: () => void; hasFilters: boolean; hasSearch: boolean; onCreateClick: () => void;
}) {
  return (
    <div className="desk-surface rounded-2xl border border-[var(--border-color)] p-16 text-center">
      <div className="w-20 h-20 rounded-2xl bg-[var(--hover-1)] flex items-center justify-center mx-auto mb-6">
        <FileText className="w-10 h-10 text-[var(--text-primary)]/20" />
      </div>
      <h3 className="text-2xl font-bold text-[var(--text-primary)] mb-3">Нет заявок</h3>
      <p className="text-base text-[var(--text-secondary)] mb-8 max-w-md mx-auto">
        {hasSearch
          ? 'По вашему запросу ничего не найдено'
          : hasFilters
            ? 'Попробуйте изменить параметры фильтрации'
            : 'Создайте первую заявку, чтобы начать работу'}
      </p>
      {hasFilters || hasSearch ? <ActionButton onClick={onReset}>Показать все заявки</ActionButton> : (
        <ActionButton className="desk-green" onClick={onCreateClick}>
          <Plus size={18} /> Создать заявку
        </ActionButton>
      )}
    </div>
  );
}
