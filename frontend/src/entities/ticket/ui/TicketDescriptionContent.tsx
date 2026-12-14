import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, ImageOff } from 'lucide-react';
import { attachmentsApi } from '@/entities/api/attachments';

import { formattedRuns, parseContent } from '../description';

export function renderInlineFormatting(text: string): React.ReactNode[] {
  return formattedRuns(text).map(({text, bold, italic}, i) => {
    const content = italic ? <em>{text}</em> : text;
    return bold ? <strong key={i}>{content}</strong> : <span key={i}>{content}</span>;
  });
}

export function LocalImage({file}: {file: File}) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  if (failed) return <span className="block p-3 pr-12 text-sm">Не удалось открыть изображение</span>;
  return url ? <img onError={() => setFailed(true)} src={url} alt={file.name} className="max-w-full max-h-[420px] rounded-xl border border-[var(--field-edge)] object-contain"/> : null;
}

// ─── Remote Image 

export function RemoteImage({ attachmentId }: { attachmentId: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    (async () => {
      try {
        const { download_url } = await attachmentsApi.getPresignedDownloadUrl(attachmentId);
        let finalUrl = download_url;
        if (finalUrl.includes('minio:9000') || finalUrl.includes('maildev:9000')) {
          finalUrl = finalUrl.replace(/http:\/\/(minio|maildev):9000/g, 'http://localhost:9900');
        }
        const res = await fetch(finalUrl);
        if (!res.ok) throw new Error('Failed');
        const blob = await res.blob();
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        if (active) { setSrc(objectUrl); setLoading(false); }
      } catch (err) {
        console.error('Remote image load failed:', attachmentId, err);
        if (active) { setFailed(true); setLoading(false); }
      }
    })();

    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [attachmentId]);

  if (loading) return (
    <div className="my-4 flex items-center gap-2 px-4 py-3 rounded-xl bg-[var(--hover-1)] border border-[var(--field-edge)]">
      <Loader2 className="w-4 h-4 animate-spin text-[var(--text-primary)]/40" />
      <span className="text-sm text-[var(--text-primary)]/40">Загрузка изображения...</span>
    </div>
  );

  if (failed || !src) return (
    <div className="my-4 flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
      <ImageOff className="w-4 h-4 text-red-400" />
      <span className="text-sm text-red-400">Не удалось загрузить изображение</span>
    </div>
  );

  return <img src={src} alt="Изображение в описании"
    className="my-4 max-w-full max-h-[400px] rounded-2xl border border-[var(--field-edge)] object-contain" />;
}

// ─── Основной компонент ──────────────────────────────────────────────────────

interface Props {
  text: string;
  className?: string;
  localImageBlocks?: Array<{ id: string; localPreview: string }>;
}

export function TicketDescriptionContent({ text, className, localImageBlocks }: Props) {
  const segments = useMemo(() => parseContent(text || ''), [text]);

  return (
    <div className={className}>
      {segments.map((seg, i) => {
        if (seg.type === 'text') {
          return seg.value
            ? <div key={i} className="whitespace-pre-wrap break-words">{renderInlineFormatting(seg.value)}</div>
            : null;
        }
        if (seg.type === 'image') return <RemoteImage key={seg.attachmentId + i} attachmentId={seg.attachmentId} />;
        if (seg.type === 'local-image') {
          const lb = localImageBlocks?.find(b => b.id === seg.localId);
          return lb?.localPreview
            ? <img key={i} src={lb.localPreview} alt="preview"
              className="my-4 max-w-full max-h-[280px] rounded-2xl border border-[var(--field-edge)] object-contain" />
            : null;
        }
        return null;
      })}
    </div>
  );
}