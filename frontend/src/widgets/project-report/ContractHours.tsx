import {useQuery} from '@tanstack/react-query';
import {contractsApi} from '@/entities/api/client';
import {collectPages} from '@/shared/lib/pagination';
import {dateText} from '@/widgets/task-gantt/stageHours';
import {duration} from './reportModel';

export function ContractHours({projectId}:{projectId:string}){
  const q=useQuery({queryKey:['contracts','project',projectId,'hours'],
    queryFn:()=>collectPages((page,size)=>contractsApi.list({project_id:projectId,page,size})),retry:false,staleTime:0});
  if(q.isPending)return <p>Проверяем договоры…</p>;
  if(q.isError)return <button onClick={()=>void q.refetch()}>Договоры недоступны · Повторить</button>;
  const plans=q.data.items.filter(c=>c.type==='Сопровождение'||c.rates?.some(r=>r.hours_subscription!=null));
  return <section className="wp-box wp-contract">
    <h3>Абонентские часы проекта</h3>
    {!plans.length?<p>В доступных договорах проекта нет абонентских часов.</p>:<>
      {plans.map(c=>{
        const values=[...new Set((c.rates??[]).flatMap(r=>r.hours_subscription==null?[]:[Number(r.hours_subscription)]))];
        return <div key={c.id}><b>{c.name}</b>
          <span>{c.status} · {dateText(c.date_start)} — {c.date_end?dateText(c.date_end):'бессрочно'}</span>
          <strong>{values.length?values.map(duration).join(' / '):'Лимит не указан'} · {c.period||'Период не указан'}</strong>
        </div>;
      })}
      <p>Показаны лимиты из ставок. Таймеры задач не привязаны к списаниям по договору, поэтому остаток неизвестен.</p>
    </>}
  </section>;
}
