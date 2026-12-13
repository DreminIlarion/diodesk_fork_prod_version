import { createPortal } from 'react-dom';
import { X, File as FileIcon, Download } from 'lucide-react';
import { type AttachmentPreviewItem } from '../model/types';
import { formatFileSize } from '../lib/attachments';

/* ───────────────── Attachment preview ───────────────── */
export function AttachmentPreviewModal({ item, onClose }: {
  item: AttachmentPreviewItem;
  onClose: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full max-w-5xl max-h-[90vh] flex flex-col bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-color)] bg-[var(--hover-1)] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-[var(--text-primary)] truncate">{item.name}</h3>
              {item.extension && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[var(--hover-2)] text-[var(--text-primary)]/55 border border-[var(--border-color)]">
                  {item.extension}
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-[var(--text-primary)]/40 flex flex-wrap gap-2">
              {item.size != null && <span>{formatFileSize(item.size)}</span>}
              {item.mimeType && <span>{item.mimeType}</span>}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-auto bg-black/20 flex items-center justify-center p-6">
          {item.isImage ? (
            <img src={item.url} alt={item.name} className="max-w-full max-h-[70vh] object-contain rounded-xl shadow-2xl" />
          ) : (
            <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center">
              <div className="w-20 h-20 mx-auto rounded-2xl bg-[var(--hover-2)] border border-[var(--border-color)] flex items-center justify-center">
                <FileIcon className="w-8 h-8 text-[var(--text-primary)]/35" />
              </div>
              <div className="mt-4 text-lg font-semibold text-[var(--text-primary)]">{item.extension || 'FILE'}</div>
              <div className="mt-2 text-sm text-[var(--text-primary)]/50 break-all">{item.name}</div>
              <div className="mt-3 text-xs text-[var(--text-primary)]/35">Для этого типа файла предпросмотр недоступен</div>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2.5 px-5 py-4 border-t border-[var(--border-color)] bg-[var(--hover-1)] shrink-0">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl bg-[var(--hover-2)] text-[var(--text-primary)]/70 font-medium hover:bg-[var(--hover-3)] text-sm">
            Закрыть
          </button>
          <a
            href={item.url}
            download={item.name}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] text-white font-medium hover:bg-[var(--accent)]/90 text-sm"
          >
            <Download className="w-4 h-4" />
            Скачать
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
