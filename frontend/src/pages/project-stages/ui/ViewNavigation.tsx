import * as Menu from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import type { ViewType } from '../model/types';
import { VIEWS } from '../model/config';
import '@/shared/ui/detailPage.css';

export function ViewNavigation({view,onChange}:{view:ViewType;onChange:(view:ViewType)=>void}) {
  const primary = ['plan','timeline','analytics'];
  const more = VIEWS.filter(item=>item.id!=='table' && !primary.includes(item.id));
  const selected = more.find(item=>item.id===view);
  return <nav className="pd-tabs stage-views" aria-label="Вид этапов">
    {VIEWS.filter(item=>primary.includes(item.id)).map(({id, icon:Icon, label}) =>
      <button key={id} type="button" aria-pressed={view===id || (id==='plan' && view==='table')} onClick={()=>onChange(id)}>
        <Icon size={17}/>{label}
      </button>)}
    <Menu.Root>
      <Menu.Trigger aria-pressed={!!selected}>{selected?.label ?? 'Ещё'}<ChevronDown size={16}/></Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="st-view-menu" align="end" sideOffset={6}>
          {more.map(({id,icon:Icon,label})=><Menu.Item key={id} data-active={view===id} onSelect={()=>onChange(id)}>
            <Icon size={17}/>{label}
          </Menu.Item>)}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  </nav>;
}
