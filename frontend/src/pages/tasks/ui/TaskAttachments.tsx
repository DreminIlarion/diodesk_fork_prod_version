import { attachmentsApi } from '@/entities/api/attachments';
import { AttachmentGallery } from '@/entities/attachment/AttachmentGallery';
import { useToast } from '@/shared/ui/use-toast';
import type { TaskAttachment } from '../model/types';
import { getAttachmentName, getAttachmentMime, getAttachmentSize } from '../lib/attachments';

type Props = {
  files: TaskAttachment[];
  onDelete?: (attachment:TaskAttachment)=>void;
  deleting?: boolean;
};

export function TaskAttachments({files,onDelete,deleting}:Props) {
  const {toast} = useToast();
  const items = files.flatMap(file=>file.id ? [{
    id:file.id,
    original_filename:getAttachmentName(file),
    mime_type:getAttachmentMime(file) || '',
    size_bytes:getAttachmentSize(file) ?? 0,
  }] : []);
  async function download(id:string) {
    try { await attachmentsApi.downloadAttachment(id); }
    catch { toast({variant:'destructive',title:'Не удалось скачать файл'}); }
  }
  return <>
    <AttachmentGallery files={items} download={download} remove={onDelete ? id=>{
      const attachment = files.find(file=>file.id===id);
      if (attachment && !deleting) onDelete(attachment);
    } : undefined}/>
    {files.filter(file=>!file.id).map((file,index)=>
      <p key={index}>{getAttachmentName(file)} · Файл недоступен</p>)}
  </>;
}
