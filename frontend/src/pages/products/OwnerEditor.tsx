import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Building2 } from 'lucide-react';
import { counterpartiesApi } from '@/entities/api/client';
import { companyDirectory } from '@/entities/api/directories';
import { ActionButton } from '@/shared/ui/ActionButton';

export type OwnerAction = {mode:'add'} | {
  mode:'edit'|'unlink'; companyId:string; name:string; linkId:string; serial:string|null;
};

export function OwnerEditor({action,productId,cancel,done}:{
  action:OwnerAction; productId:string; cancel:()=>void; done:(message:string)=>void;
}) {
  const [company,choose] = useState<{id:string;name:string}|null>(null);
  const [search,setSearch] = useState('');
  const [number,setNumber] = useState(action.mode==='edit' ? action.serial ?? '' : '');
  const companies = useQuery({...companyDirectory,enabled:action.mode==='add'});
  const matches = companies.data?.items.filter(c=>c.name.toLowerCase().includes(search.trim().toLowerCase()));
  const serial = number.trim();
  const unlink = action.mode==='unlink';
  const save = useMutation({
    mutationFn:async()=>{
      if(action.mode==='add' && company){
        await counterpartiesApi.linkProduct(company.id,{product_id:productId,serial_number:serial});
        return 'Продукт привязан · '+company.name;
      }
      if(action.mode==='edit'){
        await counterpartiesApi.updateProductLink(action.companyId,action.linkId,{serial_number:serial});
        return 'Серийный номер изменён · '+action.name;
      }
      if(action.mode==='unlink'){
        await counterpartiesApi.unlinkProduct(action.companyId,action.linkId);
        return 'Продукт отвязан · '+action.name;
      }
      throw new Error('Missing company');
    },
    onSuccess:done,
  });
  const ready = unlink || (serial && (action.mode==='add' ? company : serial!==action.serial));
  return <form className="owner-editor" onSubmit={e=>{
    e.preventDefault();
    if(ready && !save.isPending) save.mutate();
  }} onKeyDown={e=>{
    if(e.key==='Escape'){e.preventDefault();if(!save.isPending)cancel()}
  }}>
    {action.mode==='add' && (company ?
      <div className="owner-actions"><strong>{company.name}</strong>
        <button type="button" disabled={save.isPending} onClick={()=>{choose(null);setSearch('');save.reset()}}>Сменить</button>
      </div> : <>
        <label>Контрагент<input autoFocus type="search" placeholder="Поиск по названию" value={search}
          onChange={e=>setSearch(e.target.value)}/></label>
        <div className="owner-options">
          {companies.isPending ? 'Загрузка…' : companies.isError ?
            <button type="button" onClick={()=>void companies.refetch()}>Повторить загрузку</button> :
            matches?.length ? matches.map(c=><button type="button" key={c.id} onClick={()=>choose(c)}>
              <Building2 size={16}/>{c.name}
            </button>) : 'Контрагенты не найдены'}
        </div>
      </>)}
    {action.mode==='unlink' ?
      <p>Отвязать продукт от «{action.name}»{action.serial && <> с номером <strong>{action.serial}</strong></>}? Продукт останется в каталоге.</p> :
      (action.mode==='edit'||company) && <label>Серийный номер<input autoFocus required value={number}
        disabled={save.isPending} placeholder="Например, DIO-4827-001"
        onChange={e=>{setNumber(e.target.value);save.reset()}}/></label>}
    {save.isError && <p role="alert">{!unlink && isAxiosError(save.error) && save.error.response?.status===409
      ? 'Этот серийный номер уже используется. Укажите другой.' : 'Не удалось сохранить изменения. Повторите попытку.'}</p>}
    <div className="owner-actions">
      <ActionButton type="submit" variant={unlink?'default':'save'} disabled={!ready||save.isPending}>
        {save.isPending?'Сохраняем…':unlink?'Отвязать':action.mode==='edit'?'Сохранить':'Привязать'}
      </ActionButton>
      <button type="button" disabled={save.isPending} onClick={cancel}>Отмена</button>
    </div>
  </form>;
}
