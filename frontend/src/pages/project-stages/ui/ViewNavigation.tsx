import { VIEWS } from '../model/config';
import type { ViewType } from '../model/types';

export function ViewNavigation({view,onChange}:{view:ViewType;onChange:(view:ViewType)=>void}) {
  return <nav className="pd-tabs stage-views" aria-label="Вид этапов">
    {['records','plan','board','analytics'].map(key=>{
      const {id,icon:Icon,label}=VIEWS.find(v=>v.id===key)!;
      return <button key={id} type="button" aria-pressed={view===id} onClick={()=>onChange(id)}>
        <Icon size={17}/>{id==='records'?'Дерево и сроки':id==='plan'?'Список этапов':label}
      </button>;
    })}
  </nav>;
}
