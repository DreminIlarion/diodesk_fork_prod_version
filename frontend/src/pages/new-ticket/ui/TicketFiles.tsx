import { AttachmentGallery } from '@/entities/attachment/AttachmentGallery';
import { Upload } from 'lucide-react';
import type { useNewTicketModel } from '../model/useNewTicketModel';

export function TicketFiles({ model }: { model: ReturnType<typeof useNewTicketModel> }) {
  const {
    fileInputRef, handleGeneralFileSelect, openFilePicker, setIsDraggingFiles,
    handleGeneralDrop, isDraggingFiles, generalFiles, removeGeneralFile
  } = model;

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <label className="text-lg font-semibold text-[var(--text-primary)]">
          Файлы
        </label>

        <span className="text-sm text-[var(--text-primary)]/45">
          До 10 файлов · 25 МБ
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleGeneralFileSelect}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' ||
            event.key === ' '
          ) {
            event.preventDefault();
            openFilePicker();
          }
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDraggingFiles(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();

          event.dataTransfer.dropEffect = 'copy';

          setIsDraggingFiles(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();

          const related = event.relatedTarget as Node | null;

          if (
            related &&
            event.currentTarget.contains(related)
          ) {
            return;
          }

          setIsDraggingFiles(false);
        }}
        onDrop={handleGeneralDrop}
        className={`
          group flex min-h-[130px] cursor-pointer
          items-center justify-center
          rounded-2xl border-2 border-dashed
          px-6 py-6 outline-none transition
          ${isDraggingFiles
            ? 'border-amber-400 bg-amber-500/10'
            : 'border-[var(--border-color)] bg-[var(--hover-1)]/35 hover:border-amber-500/40 hover:bg-amber-500/[0.04]'
          }
        `}
      >
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
          <div
            className={`
              flex h-14 w-14 shrink-0
              items-center justify-center rounded-xl
              transition
              ${isDraggingFiles
                ? 'bg-amber-500/20'
                : 'bg-[var(--hover-2)] group-hover:bg-amber-500/10'
              }
            `}
          >
            <Upload
              className={`
                h-7 w-7 transition
                ${isDraggingFiles
                  ? 'text-amber-400'
                  : 'text-[var(--text-primary)]/50 group-hover:text-amber-400'
                }
              `}
            />
          </div>

          <div>
            <p
              className={`
                text-base font-semibold
                ${isDraggingFiles
                  ? 'text-amber-300'
                  : 'text-[var(--text-primary)]'
                }
              `}
            >
              {isDraggingFiles
                ? 'Отпустите файлы здесь'
                : 'Нажмите или перетащите файлы сюда'}
            </p>

            <p className="mt-1 text-sm text-[var(--text-primary)]/45">
              Нажать можно в любом месте этой области
            </p>
          </div>
        </div>
      </div>

      {!!generalFiles.length && <AttachmentGallery files={generalFiles} remove={removeGeneralFile}/>}
    </section>
  );
}
