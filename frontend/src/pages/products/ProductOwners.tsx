import { OwnerEditor, type OwnerAction } from './OwnerEditor';
import { ActionButton } from '@/shared/ui/ActionButton';
import { Link2, Pencil, Unlink } from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Building2 } from 'lucide-react';
import { productsApi } from '@/entities/api/products';
import { CopyValue } from '@/shared/ui/CopyValue';
import { collectPages } from '@/shared/lib/pagination';

export function ProductOwners({id}:{id:string}) {
  const [action,setAction] = useState<OwnerAction|null>(null);
  const [message,setMessage] = useState('');
  function begin(next:OwnerAction) {setMessage('');setAction(next)}
  function done(text:string) {setAction(null);setMessage(text);setQuery('')}
  const editor = action && <OwnerEditor productId={id} action={action} cancel={()=>setAction(null)} done={done}/>;
  const [query,setQuery] = useState('');
  const [limit,setLimit] = useState(5);
  const owners = useQuery({
    queryKey:['products','owners',id],
    queryFn:({signal})=>collectPages((page,size)=>productsApi.getOwners(id,page,size,signal)),
  });
  const groups = new Map<string,{name:string; numbers:Map<string,string|null>}>();
  const search = query.trim().toLowerCase();
  for (const row of owners.data?.items ?? []) {
    if (![row.name,row.serial_number].join(' ').toLowerCase().includes(search)) continue;
    const group = groups.get(row.counterparty_id) ?? {name:row.name,numbers:new Map()};
    group.numbers.set(row.id,row.serial_number);
    groups.set(row.counterparty_id,group);
  }
  return <section className="product-owners">
    <div className="owner-heading"><h3>Контрагенты {owners.data && <span>· {groups.size}</span>}</h3>
      {!action && <ActionButton type="button" onClick={()=>begin({mode:'add'})}><Link2 size={16}/>Привязать контрагента</ActionButton>}
    </div>
    {action?.mode==='add' && editor}
    {message && <p role="status">{message}</p>}
    {owners.isPending ? <p role="status">Загружаем контрагентов…</p> :
      owners.isError ? <button data-control onClick={()=>void owners.refetch()}>Не удалось загрузить. Повторить</button> :
      !owners.data.items.length ? <p>Продукт пока не привязан к контрагентам</p> : <>
        {owners.data.items.length > 3 && <input className="section-search" disabled={!!action} type="search" aria-label="Поиск по привязкам"
          placeholder="Контрагент или серийный номер" value={query} onChange={e=>{setQuery(e.target.value);setLimit(5)}}/>}
        {!groups.size && <p>Совпадений нет</p>}
        {Array.from(groups).slice(0,limit).map(([companyId,{name,numbers}])=>
          <div className="product-owner" key={companyId}>
            <Link to={'/counterparties/'+companyId} state={{fromProduct:true}}>
              <Building2 size={18}/>{name}<ArrowUpRight size={16}/>
            </Link>
            <div><small>{numbers.size>1?'Серийные номера':'Серийный номер'}</small>
              {Array.from(numbers).map(([key,num])=><div className="owner-serial" key={key}>
                {num ? <CopyValue value={num}>{num}</CopyValue> : 'Не указан'}
                {!action && <div className="owner-actions">
                  <button type="button" onClick={()=>begin({mode:'edit',companyId,name,linkId:key,serial:num})}><Pencil size={14}/>Изменить</button>
                  <button type="button" onClick={()=>begin({mode:'unlink',companyId,name,linkId:key,serial:num})}><Unlink size={14}/>Отвязать</button>
                </div>}
              </div>)}
            </div>
            {action && action.mode!=='add' && numbers.has(action.linkId) && editor}
          </div>)}
        {groups.size > limit && <button data-control onClick={()=>setLimit(limit+10)}>Показать ещё</button>}
      </>}
  </section>;
}
