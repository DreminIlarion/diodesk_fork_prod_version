import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileText, Film, Headphones, Loader2, X } from 'lucide-react';
import { attachmentsApi } from '@/entities/api/attachments';
import './chatAttachment.css';

export interface ChatFile {
  id: string;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
}

function previewKind(file: ChatFile) {
  const mime = file.mime_type?.split(';')[0];
  if (mime?.startsWith('image/')) return 'image';
  if (mime?.startsWith('video/')) return 'video';
  if (mime?.startsWith('audio/')) return 'audio';
  if (mime === 'application/pdf') return 'pdf';
  if (['text/plain', 'text/csv'].includes(mime) && file.size_bytes <= 1024 * 1024) return 'text';
  return 'file';
}

export function ChatAttachment({file, download}: { file: ChatFile; download: (id:string) => void }) {
  const kind = previewKind(file);
  const name = file.original_filename;
  const [open,setOpen] = useState(false);
  const [visible,setVisible] = useState(false);
  const [url,setUrl] = useState('');
  const [text,setText] = useState<string>();
  const [failed,setFailed] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const Icon = kind === 'video' ? Film : kind === 'audio' ? Headphones : FileText;
  const size = file.size_bytes >= 1048576 ? (file.size_bytes / 1048576).toFixed(1) + ' МБ' :
    Math.ceil(file.size_bytes / 1024) + ' КБ';

  useEffect(() => {
    if (kind !== 'image' || !card.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(card.current);
    return () => observer.disconnect();
  }, [kind]);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  const load = kind === 'image' ? visible : open;
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    const {signal} = controller;
    let blobUrl: string | undefined;
    async function read() {
      const link = await attachmentsApi.getFileUrl(file.id);
      if (signal.aborted) return;
      if (kind === 'video' || kind === 'audio') {
        setUrl(link);
        return;
      }
      const result = await fetch(link, {signal});
      if (!result.ok) throw new Error();
      if (kind === 'text') {
        const value = await result.text();
        if (!signal.aborted) setText(value);
        return;
      }
      const blob = await result.blob();
      if (signal.aborted) return;
      blobUrl = URL.createObjectURL(kind === 'pdf' ? blob.slice(0,blob.size,'application/pdf') : blob);
      setUrl(blobUrl);
    }
    void read().catch(() => { if (!signal.aborted) setFailed(true); });
    return () => {
      controller.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [load,kind,file.id]);

  const save = <button type="button" className="tc-file-action" title="Скачать"
    aria-label={'Скачать ' + name} onClick={() => download(file.id)}><Download size={17}/></button>;
  const image = kind === 'image' && !failed;
  return <div ref={card} className="tc-file" data-photo={image}>
    <button type="button" className="tc-file-open" title={name}
      aria-label={(kind === 'file' ? 'Скачать ' : 'Открыть ') + name}
      onClick={() => kind === 'file' ? download(file.id) : setOpen(true)}>
      {image ? url ? <img src={url} alt={name} onError={() => setFailed(true)}/> :
        <Loader2 className="animate-spin" size={20}/> : <><Icon size={20}/>
        <span>{name}<small>{failed ? 'Превью недоступно' : size}</small></span></>}
    </button>
    {save}
    {open && createPortal(
      <dialog ref={dialog} className="tc-viewer" aria-label={name}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onClose={() => {
          setOpen(false);
          if (kind !== 'image') { setFailed(false); setText(undefined); setUrl(''); }
        }}>
        <header><strong>{name}</strong>{save}
          <button type="button" className="tc-file-action" aria-label="Закрыть просмотр" onClick={() => dialog.current?.close()}><X size={20}/></button>
        </header>
        {failed ? <p>Не удалось открыть файл. Попробуйте скачать его.</p> :
          text !== undefined ? <pre>{text}</pre> :
          !url ? <Loader2 className="animate-spin"/> :
          kind === 'image' ? <img src={url} alt={name}/> :
          kind === 'video' ? <video src={url} controls playsInline onError={() => setFailed(true)}/> :
          kind === 'audio' ? <audio src={url} controls onError={() => setFailed(true)}/> :
          <iframe title={name} src={url}/>}
      </dialog>,document.body)}
  </div>;
}
