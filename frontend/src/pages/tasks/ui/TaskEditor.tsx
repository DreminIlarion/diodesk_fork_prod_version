import { Plus, Loader2, X, Check, File as FileIcon, Trash2 } from 'lucide-react';
import { TaskEditorSettings } from './TaskEditorSettings';
import { TicketEditor } from '@/features/ticket-editor/TicketEditor';
import { useTaskEditorModel } from '../model/useTaskEditorModel';
import { EditorTaskLinks } from './TaskLinksPanel';
import { TaskAttachmentItem } from './TaskAttachmentItem';
import { getAttachmentName, buildPendingFileKey, isImageFile, getLocalFileTypeLabel,
  formatFileSize } from '../lib/attachments';
import { AttachmentPreviewModal } from './AttachmentPreviewModal';

export function TaskEditor(props: Parameters<typeof useTaskEditorModel>[0] & {
  onRefresh: () => Promise<void>;
  onCancel: () => void;
}) {
  const model = useTaskEditorModel(props);
  const {
    saving, mode, title, setTitle, descriptionBlocks,
    setDescriptionBlocks, task, existingAttachments, setPreviewItem,
    requestDeleteAttachment, deletingAttachmentId, fileInputRef, handleDragOver,
    handleDragLeave, handleDrop, isDragOver, handleFileSelect, files, localFileUrls,
    removeFile, submit, previewItem,
    deleteAttachmentIntent, setDeleteAttachmentIntent, deleteExistingAttachment
  } = model;

  const heading = mode === 'edit' ? 'Редактирование задачи' : props.parentTask ? 'Новая подзадача' : 'Новая задача';
  const action = mode === 'edit' ? 'Сохранить изменения' : props.parentTask ? 'Создать подзадачу' : 'Создать задачу';

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0 flex-[1_1_26rem]">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">{heading}</h1>
          {props.parentTask && (
            <p className="mt-2 break-words text-sm text-[var(--text-secondary)]">
              Родительская задача · #{props.parentTask.number} · {props.parentTask.title}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={props.onCancel} disabled={saving}
            className="rounded-lg border border-[var(--border-color)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--hover-2)] disabled:opacity-50">
            Отмена
          </button>
          <button type="button" onClick={submit} disabled={!title.trim() || saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--accent-dark)] disabled:opacity-50">
            {saving ? <Loader2 className="size-4 animate-spin" /> : mode === 'create' ? <Plus className="size-4" /> : <Check className="size-4" />}
            {saving ? 'Сохранение…' : action}
          </button>
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_346px] xl:gap-7">
        <div className="min-w-0 space-y-5">
          <section className="space-y-5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 md:p-6">
            {/* Название */}
            <div>
              <label htmlFor="task-title" className="mb-2 block text-sm font-bold">
                Название <span className="text-red-400">*</span>
              </label>
              <input id="task-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Что нужно сделать?" autoFocus className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--hover-1)] px-3 py-3 text-base font-semibold outline-none focus:border-[var(--accent)]" />
            </div>

            {/* Описание */}
            <div>
              <label className="block text-sm font-bold mb-2">
                Описание
              </label>

              <TicketEditor
                blocks={descriptionBlocks}
                onChange={setDescriptionBlocks}
              />

              <p className="mt-2 text-xs text-[var(--text-secondary)]">
                Изображение можно вставить кнопкой, перетащить сюда или вставить из буфера обмена.
              </p>
            </div>
          </section>

          {mode === 'edit' && task && <EditorTaskLinks task={task} onRefresh={props.onRefresh} />}

          {/* Вложения */}
          <section className="space-y-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
            <label className="block text-base font-bold">
              Вложения <span className="text-[var(--text-secondary)] text-xs font-medium">(до 10 файлов)</span>
            </label>


            {mode === 'edit' && (
              <div>
                <div className="text-xs font-medium text-[var(--text-primary)]/45 mb-2">Уже прикреплено</div>
                {existingAttachments.length > 0 ? (
                  <div className="space-y-2">
                    {existingAttachments.map((att, i) => (
                      <TaskAttachmentItem
                        key={att.id ?? `${getAttachmentName(att)}-${i}`}
                        attachment={att}
                        onPreview={setPreviewItem}
                        onDelete={requestDeleteAttachment}
                        deleting={!!att.id && deletingAttachmentId === att.id}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="px-3 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] text-sm text-[var(--text-secondary)]">
                    У задачи пока нет вложений
                  </div>
                )}
              </div>
            )}

            <div>
              <div className="text-xs font-medium text-[var(--text-primary)]/45 mb-2">
                {mode === 'edit' ? 'Добавить новые файлы' : 'Файлы'}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`w-full border-2 border-dashed rounded-xl p-4 text-center transition-colors group ${isDragOver
                  ? 'border-[var(--accent)] bg-[var(--accent)]/5'
                  : 'border-[var(--border-color)] bg-[var(--hover-1)] hover:bg-[var(--hover-2)] hover:border-[var(--accent)]/30'
                  }`}
              >
                <input ref={fileInputRef} type="file" multiple onChange={handleFileSelect} className="hidden" />
                <div className="flex flex-col items-center gap-2">
                  <div className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-colors ${isDragOver
                    ? 'bg-[var(--accent)]/10 border-[var(--accent)]/30'
                    : 'bg-[var(--hover-3)] border-[var(--border-color)] group-hover:bg-[var(--accent)]/10 group-hover:border-[var(--accent)]/30'
                    }`}>
                    <Plus className={`w-6 h-6 transition-colors ${isDragOver ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]/40 group-hover:text-[var(--accent)]'}`} />
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-primary)] font-semibold">
                      {isDragOver ? 'Отпустите файлы' : 'Выбрать файлы'}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">или перетащите их сюда</p>
                  </div>
                </div>
              </button>
            </div>

            {files.length > 0 && (
              <div className="space-y-2">
                {files.map((f, i) => {
                  const key = buildPendingFileKey(f, i);
                  const fileUrl = localFileUrls[key];
                  const isImg = isImageFile(f);
                  const typeLabel = getLocalFileTypeLabel(f);
                  return (
                    <div key={key} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[var(--hover-2)] border border-[var(--border-color)]">
                      <button
                        type="button"
                        onClick={() => fileUrl && setPreviewItem({ name: f.name, url: fileUrl, size: f.size, mimeType: f.type, extension: typeLabel, isImage: isImg })}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        {isImg && fileUrl ? (
                          <img src={fileUrl} alt={f.name} className="w-10 h-10 rounded-lg object-cover border border-[var(--border-color)] shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[var(--hover-3)] border border-[var(--border-color)] flex items-center justify-center shrink-0">
                            <FileIcon className="w-4 h-4 text-[var(--text-primary)]/40" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-[var(--text-primary)] truncate">{f.name}</p>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[var(--hover-1)] text-[var(--text-primary)]/45 border border-[var(--border-color)] shrink-0">{typeLabel}</span>
                          </div>
                          <p className="text-[10px] text-[var(--text-primary)]/30">{formatFileSize(f.size)}</p>
                        </div>
                      </button>
                      <button type="button" onClick={() => removeFile(i)} className="text-[var(--text-primary)]/40 hover:text-red-400 p-1 shrink-0">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        <TaskEditorSettings model={model} />
      </div>

      {previewItem && (
        <AttachmentPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}

      {deleteAttachmentIntent && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => { if (!deletingAttachmentId) setDeleteAttachmentIntent(null); }} />
          <div className="relative w-full max-w-sm bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-5">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center mb-4">
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">Открепить файл?</h3>
              <p className="mt-1.5 text-sm text-[var(--text-primary)]/50">Файл будет удалён из вложений задачи.</p>
              <div className="mt-3 px-3 py-2.5 rounded-xl bg-[var(--hover-1)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]/70 break-all">
                {getAttachmentName(deleteAttachmentIntent)}
              </div>
            </div>
            <div className="flex border-t border-[var(--border-color)]">
              <button type="button" disabled={!!deletingAttachmentId} onClick={() => setDeleteAttachmentIntent(null)} className="flex-1 py-3 text-sm font-medium text-[var(--text-primary)]/60 hover:bg-[var(--hover-1)] disabled:opacity-40">Отмена</button>
              <button type="button" disabled={!!deletingAttachmentId} onClick={deleteExistingAttachment} className="flex-1 flex items-center justify-center gap-2 py-3 border-l border-[var(--border-color)] text-sm font-semibold text-red-400 hover:bg-red-500/10 disabled:opacity-40">
                {deletingAttachmentId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Открепить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
