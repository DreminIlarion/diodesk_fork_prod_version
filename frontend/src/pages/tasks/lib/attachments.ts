import { type TaskAttachment } from '../model/types';

export const buildPendingFileKey = (file: File, index: number) =>
  `${file.name}-${file.size}-${file.lastModified}-${index}`;

export const getAttachmentName = (a: TaskAttachment) =>
  a.original_filename || a.original_name || a.file_name || a.filename || a.name ||
  (a.storage_key ? a.storage_key.split('/').pop() : null) || 'Файл';


export const getAttachmentMime = (a: TaskAttachment) => a.mime_type || a.content_type || null;

export const getAttachmentSize = (a: TaskAttachment) => {
  const size =
    typeof a.size_bytes === 'number' ? a.size_bytes :
      typeof a.size === 'number' ? a.size :
        typeof a.file_size === 'number' ? a.file_size : null;
  return size != null && Number.isFinite(size) ? size : null;
};
