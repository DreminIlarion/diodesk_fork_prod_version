import '@/shared/ui/recordEditor.css';
import { displayText, singleLine } from '@/shared/lib/displayText';
import { directories } from '@/entities/api/directories';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X, Check, Pencil } from 'lucide-react';
import { projectsApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import type { Project, SimpleUser } from '@/entities/types';
import { isUserActive } from '../lib/helpers';
import { ProjectUserPicker } from './ProjectUserPicker';

/* ═══════════════════════════════════════════════════════════════
   PROJECT EDIT MODAL
═══════════════════════════════════════════════════════════════ */
export function ProjectEditModal({
  project,
  onClose,
  onSaved,
}: {
  project: Project;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const { toast } = useToast();
  const { user } = useAuthStore();

  const [name, setName] = useState(project.name ?? '');
  const [description, setDescription] = useState(project.description ?? '');
  const [ownerId, setOwnerId] = useState(project.owner_id ?? '');
  const [creatorId, setCreatorId] = useState(project.created_by ?? '');
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersLoadError, setUsersLoadError] = useState(false);
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.roles?.includes('admin') ?? false;
  const isSupportManager = user?.roles?.includes('support_manager') ?? false;
  const isOwner = Boolean(user?.id && user.id === project.owner_id);

  const canChangeOwner = isAdmin || isSupportManager || isOwner;
  const canChangeCreator = isAdmin || isSupportManager;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };

    document.addEventListener('keydown', handler);

    return () => document.removeEventListener('keydown', handler);
  }, [onClose, saving]);

  useEffect(() => {
    let alive = true;

    const loadUsers = async () => {
      setLoadingUsers(true);
      setUsersLoadError(false);

      try {
        // API ограничивает размер страницы 100 пользователями.
        const response = await directories.users();

        if (alive) {
          setUsers((response.items ?? []).filter(isUserActive));
        }
      } catch (error) {
        console.error('Failed to load users for project edit:', error);

        if (alive) {
          setUsersLoadError(true);
          toast({
            title: 'Не удалось загрузить пользователей',
            description: 'Название и описание проекта всё ещё можно изменить.',
            variant: 'destructive',
          });
        }
      } finally {
        if (alive) setLoadingUsers(false);
      }
    };

    void loadUsers();

    return () => {
      alive = false;
    };
  }, [toast]);

  const submit = async () => {
    if (!name.trim() || saving) return;

    setSaving(true);

    try {
      const updatePayload = {
        name: name.trim(),
        description: description.trim() || null,
        ...(canChangeOwner && ownerId !== (project.owner_id ?? '')
          ? { owner_id: ownerId || null }
          : {}),
        ...(canChangeCreator && creatorId !== (project.created_by ?? '')
          ? { created_by: creatorId || null }
          : {}),
      };

      await projectsApi.update(
        project.id,
        updatePayload as Parameters<typeof projectsApi.update>[1],
      );

      toast({ variant: 'success', title: 'Проект обновлён' });
      await onSaved();
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description:
          error?.response?.data?.detail ||
          'Не удалось сохранить проект',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-edit-title"
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !saving && onClose()}
      />

      <div
        className="record-editor relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center">
              <Pencil className="w-5 h-5 text-[var(--accent)]" />
            </div>

            <div>
              <h2
                id="project-edit-title"
                className="text-lg font-bold text-[var(--text-primary)]"
              >
                Редактирование проекта
              </h2>
              <p className="mt-1 text-xs font-mono text-[var(--text-muted)]">
                {project.key}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Закрыть"
            className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="re-body"><section><h3>О проекте</h3>
          <div>
            <label className="block mb-2 text-sm font-medium text-[var(--text-secondary)]">
              Название <span className="text-[var(--accent)]">*</span>
            </label>

            <input
              value={name}
              onChange={event => setName(singleLine(event.target.value))}
              placeholder="Название проекта"
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              autoFocus
            />
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-[var(--text-secondary)]">
              Описание
            </label>

            <textarea
              value={description}
              onChange={event => setDescription(displayText(event.target.value))}
              rows={4}
              placeholder="Описание проекта"
              className="w-full resize-y rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {(canChangeOwner || canChangeCreator) && (
            <div className="border-t border-[var(--border-color)] pt-5">
              <h3 className="mb-4 text-sm font-semibold text-[var(--text-primary)]">
                Ответственные
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {canChangeOwner && (
                  <ProjectUserPicker
                    label="Владелец проекта"
                    value={ownerId}
                    options={users}
                    loading={loadingUsers}
                    disabled={saving}
                    placeholder="Выберите владельца"
                    onChange={setOwnerId}
                  />
                )}

                {canChangeCreator && (
                  <ProjectUserPicker
                    label="Ответственный"
                    value={creatorId}
                    options={users}
                    loading={loadingUsers}
                    disabled={saving}
                    placeholder="Выберите ответственного"
                    onChange={setCreatorId}
                  />
                )}
              </div>

              {usersLoadError && (
                <p className="mt-3 text-xs text-amber-500">
                  Список пользователей не загрузился. Попробуйте открыть редактирование ещё раз.
                </p>
              )}
            </div>
          )}
          </section></div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-color)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--hover-2)] px-5 py-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--hover-3)] disabled:opacity-50"
          >
            Отмена
          </button>

          <ActionButton variant="save"
            type="button"
            onClick={submit}
            disabled={saving || !name.trim()}
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            Сохранить
          </ActionButton>
        </div>
      </div>
    </div>,
    document.body,
  );
}
