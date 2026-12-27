import {useQuery} from '@tanstack/react-query';
import {myProjectDirectory,projectDirectory,ticketDirectory} from '@/entities/api/directories';
import {contractsApi,tasksApi} from '@/entities/api/client';
import type {TaskViewItem} from '@/entities/task/view';
import {collectPages} from '@/shared/lib/pagination';
import {useSearchParams} from 'react-router-dom';

export type Access={staff:boolean;accountId:string};
export function useReports({staff,accountId}:Access,section:string){
  const [params,setParams]=useSearchParams();
  const selected=params.get('scope');
  function select(id:string){
    const next=new URLSearchParams(params);
    if(id)next.set('scope',id);else next.delete('scope');
    setParams(next,{replace:true});
  }
  const all=useQuery({...projectDirectory,enabled:staff});
  const company=useQuery({...myProjectDirectory(accountId),enabled:!staff});
  const directory=staff?all:company;
  const projects=directory.data?.items??[];
  const project=projects.find(p=>p.id===selected);
  const scope=project?[project]:projects;
  const ids=scope.map(p=>p.id).sort();
  const tickets=useQuery({...ticketDirectory,enabled:section!=='contracts'&&section!=='team'});
  const feed=(tickets.data?.items??[]).filter(t=>!project||(t.project?.id||t.project_id)===project.id);
  const deals=useQuery({queryKey:['contracts','portfolio',accountId],enabled:section==='contracts',
    queryFn:()=>collectPages((page,size)=>contractsApi.list({page,size})),retry:false});
  const contracts=(deals.data?.items??[]).filter(c=>!project||c.project_ids?.includes(project.id));
  const work=useQuery({
    queryKey:['tasks','analytics',accountId,ids],enabled:staff&&ids.length>0,staleTime:60000,
    refetchInterval:60000,retry:1,
    queryFn:async({signal})=>{
      const items=new Map<string,TaskViewItem>();
      const queue=ids.slice();
      async function worker(){
        for(let id=queue.shift();id;id=queue.shift()){
          for(let page=1;;page++){
            signal.throwIfAborted();
            const board=await tasksApi.getKanban({type:'project',project_id:id},{page,size:100},signal);
            const before=items.size;
            for(const col of board.columns)for(const task of col.tasks.items)items.set(task.id,task);
            if(!board.columns.some(c=>c.tasks.has_next))break;
            if(items.size===before)throw new Error('Empty task page');
          }
        }
      }
      await Promise.all(Array.from({length:Math.min(3,ids.length)},worker));
      return [...items.values()];
    }
  });
  const required=[directory,...(section==='contracts'?[deals]:section==='team'?[]:[tickets]),...(staff&&ids.length?[work]:[])];
  return {projects,scope,project,select,feed,contracts,tasks:staff?work.data??[]:[],
    error:required.find(q=>q.isError),loading:required.some(q=>q.isPending)};
}
export type Report=ReturnType<typeof useReports>;
