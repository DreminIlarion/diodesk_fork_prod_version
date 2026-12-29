import {memo,useCallback,useEffect,useMemo,useState,useRef} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {useQueryClient,useMutation} from '@tanstack/react-query';
import './branchMove.css';
import * as Menu from '@radix-ui/react-dropdown-menu';
import {CornerLeftUp,Plus} from 'lucide-react';
import {tasksApi} from '@/entities/api/client';
import {canCreateSubtask,parentIdOf,taskTree} from '@/entities/task/hierarchy';
import type {TaskViewItem as Task} from '@/entities/task/view';
import {useEntryState} from '@/shared/hooks/useEntryState';

export function useStageBranches(tasks:Task[],projectId:string,view:string,initial:string[]=[]){
  const [ids,save]=useEntryState<string[]>('branches-'+view,initial);
  const fold=useMemo(()=>new Set(ids),[ids]);
  function toggle(id:string){save(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id])}
  const [notice,setNotice]=useState<{id:string;old:string|null;label:string;undo:boolean}>();

  const [flash,setFlash]=useState<{ids:Set<string>;parent:string|null}>();
  useEffect(()=>{
    if(!flash)return;
    const timer=window.setTimeout(()=>setFlash(undefined),5000);
    return ()=>window.clearTimeout(timer);
  },[flash]);
  const client=useQueryClient();
  const byId=useMemo(()=>new Map(tasks.map(t=>[t.id,t])),[tasks]);
  const {key:entry}=useLocation();
  const storage='stage-anchor-'+entry;
  useEffect(()=>{
    const id=sessionStorage.getItem(storage);
    if(!id)return;
    const frame=requestAnimationFrame(()=>{
      const node=document.getElementById(id);
      if(node){node.scrollIntoView({block:'center',inline:'nearest'});sessionStorage.removeItem(storage)}
    });
    return ()=>cancelAnimationFrame(frame);
  },[storage]);
  const move=useMutation({
    mutationFn:({id,parent}:{id:string;parent:string|null;old:string|null;undo?:boolean})=>tasksApi.setParent(id,parent),
    onSuccess:async(_,vars)=>{
      await client.invalidateQueries({queryKey:['tasks']});
      const root=byId.get(vars.id);
      if(root)setFlash({ids:branchIds(root),parent:vars.parent});
      const dest=vars.parent?byId.get(vars.parent)?.number:'верхний уровень';
      setNotice({id:vars.id,old:vars.old,undo:!vars.undo,label:vars.undo?'Перенос отменён':byId.get(vars.id)?.number+' → '+dest});
    },
  });
  function branchIds(root:Task){
    const {branches}=taskTree(tasks,new Set());
    const ids=new Set<string>();
    const pending=[root];
    while(pending.length){
      const item=pending.pop()!;
      if(ids.has(item.id))continue;
      ids.add(item.id);
      for(const id of item.subtasks??[])if(!byId.has(id))ids.add(id);
      for(const child of branches.get(item.id)??[])pending.push(child);
    }
    return ids;
  }
  function highlightBranch(root:Task){
    const ids=branchIds(root);
    const rows:HTMLElement[]=[];
    for(const node of document.querySelectorAll<HTMLElement>('[data-branch-target]')){
      const id=node.dataset.branchTarget;
      if(node.dataset.branchScope!==view || !id || !ids.has(id))continue;
      node.dataset.dragBranch=id===root.id?'root':'child';
      rows.push(node);
    }
    const badge=document.createElement('span');
    badge.className='bm-count';
    const prefix=Array.from(ids).some(id=>!byId.has(id))?'≥ ':'';
    badge.textContent=`Подзадач: ${prefix}${ids.size-1} · Всего: ${prefix}${ids.size}`;
    document.body.appendChild(badge);
    return {rows,badge};

  }
  const pointer=useRef<{branch?:ReturnType<typeof highlightBranch>;x:number;y:number;node?:HTMLElement;parent?:string|null} | null>(null);
  function reset(){
    pointer.current?.node?.removeAttribute('data-preview');
    pointer.current?.branch?.badge.remove();
    pointer.current?.branch?.rows.forEach(row=>row.removeAttribute('data-drag-branch'));
    pointer.current=null;
  }
  useEffect(()=>reset,[]);
  function point(task:Task,e:React.PointerEvent){
    const state=pointer.current;
    if(!state)return;
    state.node?.removeAttribute('data-preview');
    state.node=undefined;
    state.parent=undefined;
    if(Math.hypot(e.clientX-state.x,e.clientY-state.y)<7)return;
    if(!state.branch)setFlash(undefined);
    state.branch??=highlightBranch(task);
    const {badge}=state.branch;
    const left=Math.max(4,Math.min(e.clientX+14,window.innerWidth-badge.offsetWidth-6));
    const top=e.clientY>54?e.clientY-48:e.clientY+18;
    badge.style.transform=`translate3d(${left}px,${top}px,0)`;
    const node=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-branch-target]');
    if(!node || node.dataset.dragBranch || node.dataset.branchScope!==view || node.dataset.branchStage!==(task.stage_id||''))return;
    const row=byId.get(node.dataset.branchTarget||'');
    if(row && (row.id===task.id || row.project_id!==task.project_id))return;
    const up=row && row.id===parentIdOf(task);
    const id=up?parentIdOf(row):row?.id;
    const parent=id?byId.get(id):undefined;
    if(id && (!parent || !canCreateSubtask(parent) || parent.stage_id!==task.stage_id))return;
    if((id??null)===(parentIdOf(task)??null))return;
    const seen=new Set<string>();
    for(let p=parent;p;p=byId.get(parentIdOf(p)??'')){
      if(p.id===task.id || seen.has(p.id))return;
      seen.add(p.id);
    }
    node.dataset.preview=up?'up':'inside';
    state.node=node;
    state.parent=id??null;
  }
  const {mutate,isPending}=move;
  const relocate=useCallback((task:Task,parent:string|null)=>{
    if(isPending)return;
    setNotice(undefined);
    mutate({id:task.id,parent,old:parentIdOf(task)??null});
    if(parent)save(old=>old.includes(parent)?old.filter(x=>x!==parent):old);
  },[isPending,mutate,save]);
  function lift(task:Task){
    const old=parentIdOf(task);
    if(!old)return null;
    const current=byId.get(old);
    const next=current && parentIdOf(current);
    return <LevelMenu task={task} current={current} destination={next?byId.get(next):undefined}
      pending={isPending} relocate={relocate}/>;
  }
  const dragProps=(task:Task)=>({
    draggable:false,
    style:{touchAction:'none',userSelect:'none'} as const,
    title:'Перетащите на нового родителя. На текущего — поднять на уровень',
    onPointerDown:(e:React.PointerEvent)=>{
      if(move.isPending || e.button!==0 || !e.isPrimary)return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      pointer.current={x:e.clientX,y:e.clientY};
    },
    onPointerMove:(e:React.PointerEvent)=>{if(e.isPrimary)point(task,e)},
    onPointerCancel:reset,onLostPointerCapture:reset,
    onPointerUp:(e:React.PointerEvent)=>{
      if(!pointer.current || !e.isPrimary)return;
      point(task,e);
      const parent=pointer.current.parent;
      reset();
      if(parent===undefined)return;
      relocate(task,parent);
    },
  });
  function target(stageId:string,row?:Task){
    return {'data-branch-target':row?.id??'root','data-branch-stage':stageId,'data-branch-scope':view,
      'data-moved':row && flash?(flash.ids.has(row.id)?'branch':row.id===flash.parent?'parent':undefined):undefined};
  }
  function plus(id:string,t?:Task){
    const sibling=t && !canCreateSubtask(t);
    const parent=sibling?byId.get(parentIdOf(t)??''):t;
    const useParent=parent && canCreateSubtask(parent) && (parent.stage_id||'')===id;
    const label=useParent?(sibling?'Создать на том же уровне':'Создать подзадачу для '+parent.number):'Создать задачу в этапе';
    const anchor='branch-'+(t?.id??'stage-'+id);
    return <Link onPointerDown={e=>e.stopPropagation()} id={anchor} className="sp-plus" title={label} aria-label={label} state={{origin:view==='task-list'?'task-list':view==='board-gantt'?'board-gantt':'stage'}}
      onClick={e=>{e.stopPropagation();sessionStorage.setItem(storage,anchor)}}
      to={'/tasks/new?project_id='+(t?.project_id||projectId)+(id?'&stage_id='+id:'')+(useParent?'&parent_id='+parent.id:'')}><Plus size={17}/></Link>;
  }
  const bar=move.isPending?<div className="bm-notice" role="status">Сохраняем перенос…</div>:move.isError?<div className="bm-notice" role="alert">Перенос не выполнен<button onClick={()=>move.reset()}>Закрыть</button></div>:notice?<div className="bm-notice" role="status">
    <span>{notice.label}</span>
    {notice.undo&&<button onClick={()=>{move.mutate({id:notice.id,parent:notice.old,old:null,undo:true});setNotice(undefined)}}>Отменить</button>}
    <button aria-label="Закрыть" onClick={()=>setNotice(undefined)}>×</button>
  </div>:null;
  return {fold,save,toggle,lift,dragProps,target,plus,bar,byId};
}


// Keep menus of unaffected branches mounted when folding a sibling.
const LevelMenu = memo(function LevelMenu({task,current,destination,pending,relocate}:{
  task:Task; current?:Task; destination?:Task; pending:boolean;
  relocate:(task:Task,parent:string|null)=>void;
}){
    const next=current && parentIdOf(current);

    const allowed=destination && canCreateSubtask(destination) && destination.stage_id===task.stage_id && destination.project_id===task.project_id;
    const label='Изменить уровень '+task.number;
    return <Menu.Root modal={false}>
      <Menu.Trigger className="bm-lift" disabled={pending} title="Поднять на уровень или сделать самостоятельной" aria-label={label}
        onClick={e=>e.stopPropagation()}><CornerLeftUp size={16}/></Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="bm-levels" align="start" sideOffset={5} collisionPadding={8}
          onClick={e=>e.stopPropagation()} onCloseAutoFocus={e=>e.preventDefault()}>
          <Menu.Label>{task.number} · Изменить уровень</Menu.Label>
          {(!current || next) && <Menu.Item disabled={!allowed} onSelect={()=>{if(next && allowed)relocate(task,next)}}>
            Поднять на один уровень
            <small>{allowed && destination?'Новый родитель — '+destination.number+' · '+destination.title:
              destination?'Нельзя вложить в '+destination.number:'Родитель вне текущего списка'}</small>
          </Menu.Item>}
          <Menu.Item onSelect={()=>relocate(task,null)}>
            Сделать самостоятельной
            <small>{task.stage_id?'Верхний уровень этого этапа':'Верхний уровень без родителя'}</small>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>;
});
