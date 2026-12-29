import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { ProjectStageResponse as Stage } from '@/entities/types';
import type { TaskViewItem as Task } from '@/entities/task/view';
import { ActionButton } from '@/shared/ui/ActionButton';

export type ExportData = {
  stages: Stage[];
  tasks?: Task[];
  users: Record<string,{full_name?:string|null}>;
  project?: string;
};

export function GanttExport(data: ExportData) {
  const [busy,setBusy] = useState(false);
  const [failed,setFailed] = useState(false);
  return <div>
    <ActionButton type="button" disabled={busy} onClick={async()=>{
      setBusy(true);
      setFailed(false);
      try {
        const {downloadGantt}=await import('./exportGantt');
        downloadGantt(data);
      } catch {
        setFailed(true);
      } finally {setBusy(false)}
    }}>
      {busy?<Loader2 size={16} className="animate-spin"/>:<Download size={16}/>}В Excel
    </ActionButton>
    {failed && <p role="alert">Не удалось подготовить файл. Повторите выгрузку.</p>}
  </div>;
}
