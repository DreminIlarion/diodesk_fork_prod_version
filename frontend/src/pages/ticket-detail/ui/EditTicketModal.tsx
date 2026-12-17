import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { ActionButton } from '@/shared/ui/ActionButton';
import { Loader2, X, Plus } from 'lucide-react';
import { TicketEditor } from '@/features/ticket-editor/TicketEditor';
import type { useTicketDetailModel } from '../model/useTicketDetailModel';

export function EditTicketModal({ model }: { model: ReturnType<typeof useTicketDetailModel> & { ticket: NonNullable<ReturnType<typeof useTicketDetailModel>['ticket']> } }) {
  const {
    savingEdit, setShowEditModal, ticket, editTitle, setEditTitle, editDescBlocks,
    setEditDescBlocks, setEditPriority, editPriority, editTags, setEditTags, editNewTag,
    setEditNewTag, handleSaveEdit, project, loadingProject, editStageId, setEditStageId
  } = model;

  const stages = [...(project?.stages ?? [])].sort((a, b) => a.execution_order - b.execution_order);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !savingEdit && setShowEditModal(false)}
      />
      <div
        className="relative w-full max-w-3xl max-h-[90vh] flex flex-col bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex-shrink-0">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Редактировать заявку
            </h2>
            <p className="text-sm text-[var(--text-primary)]/40 mt-0.5">
              #{ticket.number}
            </p>
          </div>
          <button
            onClick={() => setShowEditModal(false)}
            disabled={savingEdit}
            className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6">
          <div>
            <label className="block text-base font-medium text-[var(--text-primary)]/70 mb-2">
              Тема <span className="text-[var(--accent)]">*</span>
            </label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-base focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </div>

          {ticket.project_id && (
            <div>
              <label htmlFor="edit-ticket-stage" className="block text-base font-medium mb-2">Этап проекта</label>
              <Select value={editStageId || 'none'} onValueChange={value => setEditStageId(value === 'none' ? '' : value)}
                disabled={savingEdit || loadingProject || !stages.length}>
                <SelectTrigger id="edit-ticket-stage" className="h-12 rounded-xl px-4 text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" className="z-[100] max-h-64 w-[var(--radix-select-trigger-width)]">
                  {!ticket.stage_id && <SelectItem value="none">Без этапа</SelectItem>}
                  {ticket.stage_id && !stages.some(stage => stage.id === ticket.stage_id) &&
                    <SelectItem value={ticket.stage_id}>Текущий этап</SelectItem>}
                  {stages.map(stage => <SelectItem key={stage.id} value={stage.id}>
                    {stage.execution_order}. {stage.name}
                  </SelectItem>)}
                </SelectContent>
              </Select>
              {!stages.length && <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {loadingProject ? 'Загружаем этапы…' : project ? 'В проекте пока нет этапов.' : 'Не удалось загрузить этапы проекта.'}
              </p>}
            </div>
          )}

          <div>
            <label className="block text-base font-medium text-[var(--text-primary)]/70 mb-2">
              Описание
            </label>
            <TicketEditor blocks={editDescBlocks} onChange={setEditDescBlocks} />
          </div>

          <div>
            <label className="block text-base font-medium text-[var(--text-primary)]/70 mb-3">
              Приоритет
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { value: 'low', label: 'Низкий', cls: 'priority-low' },
                { value: 'medium', label: 'Средний', cls: 'priority-medium' },
                { value: 'high', label: 'Высокий', cls: 'priority-high' },
                { value: 'critical', label: 'Критический', cls: 'priority-critical' },
              ].map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setEditPriority(p.value)}
                  className={`px-3 py-2.5 rounded-xl text-base font-medium border transition-all ${editPriority === p.value
                    ? p.cls
                    : 'bg-[var(--hover-1)] border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--hover-2)]'
                    }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-base font-medium text-[var(--text-primary)]/70 mb-3">
              Теги
            </label>

            <div className="flex flex-wrap gap-2 mb-3">
              {editTags.map((tag) => (
                <span
                  key={tag.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-base font-medium"
                  style={{
                    backgroundColor: (tag.color || '#64748b') + '25',
                    color: tag.color || '#94a3b8',
                  }}
                >
                  {tag.name}
                  <button
                    type="button"
                    onClick={() => setEditTags((p) => p.filter((t) => t.name !== tag.name))}
                    className="text-[var(--text-primary)]/40 hover:text-[var(--accent)]"
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                value={editNewTag}
                onChange={(e) => setEditNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const n = editNewTag.trim();
                    if (n && !editTags.some((t) => t.name.toLowerCase() === n.toLowerCase())) {
                      setEditTags((p) => [...p, { name: n, color: '#64748b' }]);
                      setEditNewTag('');
                    }
                  }
                }}
                placeholder="Новый тег (Enter)"
                className="flex-1 px-4 py-2.5 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-base placeholder-[var(--text-muted)] focus:outline-none"
              />

              <button
                type="button"
                disabled={!editNewTag.trim()}
                onClick={() => {
                  const n = editNewTag.trim();
                  if (n && !editTags.some((t) => t.name.toLowerCase() === n.toLowerCase())) {
                    setEditTags((p) => [...p, { name: n, color: '#64748b' }]);
                    setEditNewTag('');
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/60 disabled:opacity-30"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--hover-1)] flex-shrink-0">
          <button
            onClick={() => setShowEditModal(false)}
            disabled={savingEdit}
            className="px-5 py-2.5 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/70 text-base"
          >
            Отмена
          </button>
          <ActionButton variant="save"
            onClick={handleSaveEdit}
            disabled={savingEdit || !editTitle.trim()}
          >
            {savingEdit && <Loader2 size={16} className="animate-spin" />}
            {savingEdit ? 'Сохранение...' : 'Сохранить'}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
