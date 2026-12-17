import { type TaskAttachment } from '../model/types';

export const formatFileSize = (b: number) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`;

export const fixPresignedUrl = (url: string) =>
  url.replace(/http:\/\/(minio|maildev):9000/g, 'http://localhost:9900');

const getFileExtension = (name?: string | null) => {
  const v = String(name ?? '').split('?')[0].split('#')[0];
  const i = v.lastIndexOf('.');
  return i >= 0 ? v.slice(i + 1).toUpperCase() : '';
};

const MIME_LABELS: Record<string, string> = {
  'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WEBP', 'image/gif': 'GIF',
  'image/svg+xml': 'SVG', 'application/pdf': 'PDF', 'text/plain': 'TXT', 'text/csv': 'CSV',
  'application/zip': 'ZIP', 'application/x-rar-compressed': 'RAR',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.ms-excel': 'XLS',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
  'application/vnd.ms-powerpoint': 'PPT',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
};

const getMimeShortLabel = (mime?: string | null) => {
  const m = String(mime ?? '').toLowerCase();
  return MIME_LABELS[m] || '';
};

export const isImageFile = (file?: Pick<File, 'type' | 'name'> | null) => {
  if (!file) return false;
  const mime = String(file.type ?? '').toLowerCase();
  return mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(file.name ?? ''));
};

export const buildPendingFileKey = (file: File, index: number) =>
  `${file.name}-${file.size}-${file.lastModified}-${index}`;

export const getAttachmentName = (a: TaskAttachment) =>
  a.original_filename || a.original_name || a.file_name || a.filename || a.name ||
  (a.storage_key ? a.storage_key.split('/').pop() : null) || 'Файл';

const getAttachmentUrl = (a: TaskAttachment) => a.file_url || a.url || '';

export const getAttachmentMime = (a: TaskAttachment) => a.mime_type || a.content_type || null;

export const getAttachmentSize = (a: TaskAttachment) => {
  const size =
    typeof a.size_bytes === 'number' ? a.size_bytes :
      typeof a.size === 'number' ? a.size :
        typeof a.file_size === 'number' ? a.file_size : null;
  return size != null && Number.isFinite(size) ? size : null;
};

export const getAttachmentTypeLabel = (a: TaskAttachment) =>
  getFileExtension(getAttachmentName(a)) ||
  getFileExtension(a.storage_key) ||
  getMimeShortLabel(getAttachmentMime(a)) ||
  'FILE';

export const getLocalFileTypeLabel = (file: File) =>
  getFileExtension(file.name) || getMimeShortLabel(file.type) || 'FILE';

export const isImageAttachment = (a: TaskAttachment) => {
  const mime = String(a.mime_type || a.content_type || '').toLowerCase();
  const probe = `${getAttachmentName(a)} ${a.storage_key ?? ''}`.toLowerCase();
  return mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(probe);
};
