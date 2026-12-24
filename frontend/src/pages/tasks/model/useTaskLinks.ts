import { useEffect, useState } from 'react';
import { tasksApi } from '@/entities/api/client';
import type { TaskBrief } from '@/entities/types';

export function useTaskLinks(taskId: string, load: typeof tasksApi.getSubtasks) {
  const [items, setItems] = useState<TaskBrief[]>([]);
  const [loading,setLoading] = useState(true);
  const [failed,setFailed] = useState(false);
  const [revision,setRevision] = useState(0);
  useEffect(()=>{
    let active = true;
    setLoading(true);
    setFailed(false);
    setItems([]);
    async function fetchLinks() {
      const tasks = new Map<string,TaskBrief>();
      for (let page=1;active;page++) {
        const result = await load(taskId,page,100);
        for (const item of result.items) tasks.set(item.id,item);
        if (!result.has_next || !result.items.length) break;
      }
      if (active) setItems([...tasks.values()]);
    }
    fetchLinks().catch(()=>{if(active) setFailed(true);})
      .finally(()=>{if(active) setLoading(false);});
    return ()=>{active=false;};
  },[taskId,load,revision]);
  const reload = ()=>setRevision(n=>n+1);
  return {items,total:items.length,loading,failed,reload,retry:reload};
}
