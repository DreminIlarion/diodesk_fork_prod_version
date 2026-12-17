import { ActionButton } from '@/shared/ui/ActionButton';
import { Plus, User, UserCheck, X } from 'lucide-react';
import { useContactsTabModel } from '../model/useContactsTabModel';
import { ContactsList } from './ContactsList';
import { ContactForm } from './ContactForm';

// ─── Вкладка контактных лиц ───────────────────────────────────────────────────

// ─── Вкладка контактных лиц ───────────────────────────────────────────────────
export function ContactsTab(props: Parameters<typeof useContactsTabModel>[0]) {
  const model = useContactsTabModel(props);
  const {
    persons, showForm, resetForm, setConfirmDelete, setEditingPerson, setShowForm
  } = model;

  return (
    <div className="bg-[var(--hover-2)] rounded-2xl border border-[var(--border-color)] overflow-hidden">
      {/* HEADER */}
      <div className="px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserCheck
            size={18}
            className="text-[var(--text-primary)]/40 shrink-0"
          />

          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Контактные лица
          </h2>

          {persons.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--hover-3)] text-sm text-[var(--text-primary)]/50">
              {persons.length}
            </span>
          )}
        </div>

        <ActionButton aria-label={showForm ? 'Отмена' : 'Добавить контакт'}
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setConfirmDelete(null);
              setEditingPerson(null);
              setShowForm(true);
            }
          }}
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}

          <span className="hidden sm:inline">
            {showForm ? 'Отмена' : 'Добавить'}
          </span>
        </ActionButton>
      </div>

      {/* CONTENT */}
      <div className="p-4 sm:p-6">
        {/* FORM */}
        {showForm && (
          <ContactsList model={model} />
        )}

        {/* EMPTY */}
        {persons.length === 0 && !showForm ? (
          <div className="text-center py-14 sm:py-16">
            <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-[var(--hover-1)] flex items-center justify-center">
              <User
                size={23}
                className="text-[var(--text-primary)]/20"
              />
            </div>

            <p className="text-[var(--text-primary)]/60 text-base font-semibold">
              Контактных лиц пока нет
            </p>

            <p className="text-[var(--text-primary)]/35 text-sm mt-1 mb-5">
              Добавьте сотрудника для связи с контрагентом
            </p>

            <ActionButton
              type="button"
              onClick={() => {
                setEditingPerson(null);
                setConfirmDelete(null);
                setShowForm(true);
              }}
            >
              <Plus size={15} />
              Добавить контакт
            </ActionButton>
          </div>
        ) : (
          /* CONTACT LIST */
          persons.length > 0 && (
            <ContactForm model={model} />
          )
        )}
      </div>
    </div>
  );
}
