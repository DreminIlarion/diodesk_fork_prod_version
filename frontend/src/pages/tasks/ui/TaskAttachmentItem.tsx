import { useState, useEffect } from 'react';
import { Loader2, Eye, File as FileIcon, Trash2 } from 'lucide-react';
import { attachmentsApi } from '@/entities/api/attachments';
import { type TaskAttachment, type AttachmentPreviewItem } from '../model/types';
import { getAttachmentName, getAttachmentSize, getAttachmentMime, isImageAttachment,
  getAttachmentTypeLabel, fixPresignedUrl, formatFileSize } from '../lib/attachments';

export function TaskAttachmentItem({ attachment, onPreview, onDelete, deleting = false, }: {
  attachment: TaskAttachment;
  onPreview: (item: AttachmentPreviewItem) => void;
  onDelete?: (attachment: TaskAttachment) => void;
  deleting?: boolean;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const name = getAttachmentName(attachment);
  const size = getAttachmentSize(attachment);
  const mimeType = getAttachmentMime(attachment);
  const isImage = isImageAttachment(attachment);
  const typeLabel = getAttachmentTypeLabel(attachment);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    const attachmentId = attachment.id;
    if (!attachmentId) {
      setError(true);
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const { download_url } = await attachmentsApi.getPresignedDownloadUrl(attachmentId);
        const fixedUrl = fixPresignedUrl(download_url);
        const res = await fetch(fixedUrl);
        if (!res.ok) throw new Error('download failed');
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) { setUrl(objectUrl); setLoading(false); }
      } catch {
        if (!cancelled) { setError(true); setLoading(false); }
      }
    })();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment.id]);

  if (loading) {
    return (
      <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)]">
        <div className="w-12 h-12 rounded-lg bg-[var(--hover-2)] border border-[var(--border-color)] flex items-center justify-center shrink-0">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--text-primary)]/35" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate">{name}</p>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[var(--hover-2)] text-[var(--text-primary)]/45 border border-[var(--border-color)]">{typeLabel}</span>
          </div>
          <p className="text-xs text-[var(--text-primary)]/35">Загрузка предпросмотра...</p>
        </div>
      </div>
    );
  }

  if (error || !url) {
    return (
      <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-red-500/20 bg-red-500/5">
        <div className="w-12 h-12 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
          <FileIcon className="w-5 h-5 text-red-400" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-red-400 truncate">{name}</p>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">{typeLabel}</span>
          </div>
          <p className="text-xs text-red-400/70">Не удалось загрузить файл</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] hover:bg-[var(--hover-2)] transition-colors group">
      <button
        type="button"
        onClick={() =>
          onPreview({
            name,
            url,
            size,
            mimeType,
            extension: typeLabel,
            isImage,
          })
        }
        className="flex items-center gap-3 min-w-0 flex-1 text-left"
      >
        {isImage ? (
          <img
            src={url}
            alt={name}
            className="w-12 h-12 rounded-lg object-cover border border-[var(--border-color)] shrink-0"
          />
        ) : (
          <div className="w-12 h-12 rounded-lg bg-[var(--hover-3)] border border-[var(--border-color)] flex items-center justify-center shrink-0">
            <FileIcon className="w-5 h-5 text-[var(--text-primary)]/40" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)]">
              {name}
            </p>

            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[var(--hover-2)] text-[var(--text-primary)]/45 border border-[var(--border-color)] shrink-0">
              {typeLabel}
            </span>
          </div>

          <p className="text-xs text-[var(--text-primary)]/35">
            {size != null
              ? formatFileSize(size)
              : 'Размер неизвестен'}
          </p>
        </div>

        <Eye className="w-4 h-4 text-[var(--text-primary)]/25 shrink-0" />
      </button>

      {onDelete && attachment.id && (
        <button
          type="button"
          disabled={deleting}
          onClick={() => onDelete(attachment)}
          title="Открепить файл"
          className="p-2 rounded-lg text-[var(--text-primary)]/30 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40 shrink-0"
        >
          {deleting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Trash2 className="w-4 h-4" />
          )}
        </button>
      )}
    </div>
  );
}
