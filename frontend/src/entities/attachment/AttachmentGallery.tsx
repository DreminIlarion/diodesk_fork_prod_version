import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Download, FileText, Film, Headphones, Loader2, Minus, Plus, X } from 'lucide-react';
import { attachmentsApi } from '@/entities/api/attachments';
import './gallery.css';

type Remote = {id:string; original_filename:string; mime_type:string; size_bytes:number};
type Local = {id:string; file:File; preview?:string};
type Item = Remote | Local;
type Props = {files:Item[]; download?:(id:string)=>void; remove?:(id:string)=>void};

function describe(item:Item) {
  const local = 'file' in item;
  const name = local ? item.file.name : item.original_filename;
  const bytes = local ? item.file.size : item.size_bytes;
  const mime = (local ? item.file.type : item.mime_type)?.split(';')[0].toLowerCase() || '';
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  const kind = mime.startsWith('image/') || /^(jpe?g|png|gif|webp|bmp|avif)$/.test(ext) ? 'image' :
    mime.startsWith('audio/') ? 'audio' : mime.startsWith('video/') ? 'video' :
    /^(mp3|wav|m4a|ogg|opus|flac|aac)$/.test(ext) ? 'audio' :
    /^(mp4|webm|mov|m4v|ogv)$/.test(ext) ? 'video' :
    mime==='application/pdf' || ext==='pdf' ? 'pdf' :
    (mime.startsWith('text/') || /^(txt|csv|md|log|json|xml)$/.test(ext)) && bytes<=1024*1024 ? 'text' : 'file';
  const size = bytes<1024 ? bytes+' Б' : bytes<1048576 ? Math.ceil(bytes/1024)+' КБ' : (bytes/1048576).toFixed(1)+' МБ';
  return {name,kind,size,format:ext && ext.length<=8 ? ext.toUpperCase() : 'Файл'};
}

function Thumbnail({item,active}:{item:Item;active:boolean}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible,show] = useState(false);
  const [url,setUrl] = useState('');
  const [failed,fail] = useState(false);
  const {kind} = describe(item);
  const Icon = kind==='audio'?Headphones:kind==='video'?Film:FileText;
  useEffect(()=>{
    if (kind!=='image' || !ref.current) return;
    const observer = new IntersectionObserver(([entry])=>{
      if (entry.isIntersecting) { show(true); observer.disconnect(); }
    });
    observer.observe(ref.current);
    return ()=>observer.disconnect();
  },[kind]);
  const local = 'file' in item ? item.file : undefined;
  const preview = 'file' in item ? item.preview : undefined;
  const load = visible || active;
  useEffect(()=>{
    if (kind!=='image' || !load) return;
    if (local) {
      const src = preview || URL.createObjectURL(local);
      setUrl(src);
      return ()=>{if(!preview) URL.revokeObjectURL(src)};
    }
    let ignore = false;
    attachmentsApi.getFileUrl(item.id).then(link=>{if(!ignore)setUrl(link)}).catch(()=>{if(!ignore)fail(true)});
    return ()=>{ignore=true};
  },[kind,load,item.id,local,preview]);
  return <span className="ag-thumb" ref={ref}>
    {kind!=='image'||failed ? <Icon size={22}/> : url ? <img alt="" src={url} onError={()=>fail(true)}/> : <Loader2 className="animate-spin" size={18}/>}
  </span>;
}

function Content({item,zoom}:{item:Item;zoom:number}) {
  const {name,kind} = describe(item);
  const [url,setUrl] = useState('');
  const [text,setText] = useState<string>();
  const [error,setError] = useState(false);
  const local = 'file' in item ? item.file : undefined;
  useEffect(()=>{
    if (kind==='file') return;
    const controller = new AbortController();
    const {signal} = controller;
    let objectUrl = '';
    async function load() {
      const link = local ? '' : await attachmentsApi.getFileUrl(item.id);
      if (signal.aborted) return;
      if (!local && (kind==='video'||kind==='audio')) {setUrl(link);return}
      let data:Blob;
      if (local) data=local;
      else {
        const response = await fetch(link,{signal});
        if (!response.ok) throw Error();
        data = await response.blob();
      }
      if (signal.aborted) return;
      if (kind==='text') {
        if(data.size>1048576) throw Error();
        const value = await data.text();
        if (!signal.aborted) setText(value);
        return;
      }
      objectUrl=URL.createObjectURL(kind==='pdf'?data.slice(0,data.size,'application/pdf'):data);
      setUrl(objectUrl);
    }
    void load().catch(()=>{if(!signal.aborted)setError(true)});
    return ()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)};
  },[item.id,local,kind]);

  if (kind==='file'||error) return <p role="status">{error?'Не удалось открыть файл.':'Предпросмотр для этого файла недоступен.'} {local?'Откройте его на устройстве.':'Скачайте файл для просмотра.'}</p>;
  if (text!==undefined) return <pre>{text || 'Пустой файл'}</pre>;
  if (!url) return <Loader2 role="status" aria-label="Загрузка файла" className="animate-spin"/>;
  if (kind==='image') return <img src={url} style={{width:zoom+'%',height:zoom+'%'}} alt={name} onError={()=>setError(true)}/>;
  if (kind==='video') return <video src={url} preload="metadata" controls playsInline onError={()=>setError(true)}/>;
  if (kind==='audio') return <audio src={url} preload="metadata" controls onError={()=>setError(true)}/>;
  return <iframe title={name} src={url}/>;
}

export function AttachmentGallery({files,download,remove}:Props) {
  const [selected,select] = useState<string>();
  const [zoom,setZoom] = useState(100);
  const dialog = useRef<HTMLDialogElement>(null);
  const index = files.findIndex(file=>file.id===selected);
  const item = files[index];
  const open = (file:Item) => {select(file.id);setZoom(100)};
  const move = (offset:number)=>open(files[(index+offset+files.length)%files.length]);
  useEffect(()=>{
    if(index<0) return;
    const el = dialog.current!;
    if(!el.open) el.showModal();
  },[index]);
  const save = (file:Item)=> download && <button type="button" title="Скачать" aria-label={'Скачать '+describe(file).name} onClick={()=>download(file.id)}><Download size={18}/></button>;
  return <>
    <div className="ag-files">
      {files.map(file=>{
        const {name,size,format,kind} = describe(file);
        return <article key={file.id} data-kind={kind}>
          <button type="button" className="ag-open" title={name} aria-haspopup="dialog" onClick={()=>open(file)}>
            <Thumbnail item={file} active={file.id===selected}/>
            <span><strong>{name}</strong><small>{format} · {size}</small></span>
          </button>
          {save(file)}
          {remove && <button type="button" aria-label={'Удалить '+name} onClick={()=>remove(file.id)}><X size={18}/></button>}
        </article>;
      })}
    </div>
    {item && createPortal(<dialog className="ag-viewer" ref={dialog} aria-label={describe(item).name}
      onClose={()=>select(undefined)}
      onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}
      onKeyDown={e=>{
        if(e.target instanceof HTMLMediaElement || files.length<2) return;
        if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
      }}>
      <header><span aria-live="polite"><strong>{describe(item).name}</strong><small>{describe(item).format} · {describe(item).size}</small></span>
        {save(item)}
        <button type="button" aria-label="Закрыть просмотр" onClick={()=>dialog.current?.close()}><X size={21}/></button>
      </header>
      <section key={item.id}><Content item={item} zoom={zoom}/></section>
      <footer>
        {files.length>1 && <div>
          <button type="button" aria-label="Предыдущий файл" onClick={()=>move(-1)}><ChevronLeft/></button>
          <span>{index+1} из {files.length}</span>
          <button type="button" aria-label="Следующий файл" onClick={()=>move(1)}><ChevronRight/></button>
        </div>}
        {describe(item).kind==='image' && <div>
          <button type="button" aria-label="Уменьшить" disabled={zoom<=100} onClick={()=>setZoom(zoom-50)}><Minus size={18}/></button>
          <button type="button" aria-label="Сбросить масштаб" onClick={()=>setZoom(100)}>{zoom}%</button>
          <button type="button" aria-label="Увеличить" disabled={zoom>=400} onClick={()=>setZoom(zoom+50)}><Plus size={18}/></button>
        </div>}
      </footer>
    </dialog>,document.body)}
  </>;
}
