import * as Menu from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { type ViewType } from '../model/types';
import { VIEWS } from '../model/config';

/* ═══════════════════════════════════════════════════════════════
   VIEW NAVIGATION
   ═══════════════════════════════════════════════════════════════ */
export function ViewNavigation({ view, onChange }: {
  view: ViewType; onChange: (view: ViewType) => void;
}) {
  const main = ['table','board','timeline'].map(key => VIEWS.find(item => item.id === key)!);
  const more = VIEWS.filter(item => !main.includes(item));
  const selected = more.find(item => item.id === view);
  return (
    <nav className="st-views st-switch" aria-label="Вид этапов">
      {main.map(({id,label,icon:Icon}) => (
        <button type="button" key={id} onClick={() => onChange(id)} aria-pressed={view === id}>
          {view === id && <motion.span layoutId="st-underline" transition={{ duration:0.18 }}/>}
          <Icon size={17}/>{label}
        </button>
      ))}
      <Menu.Root>
        <Menu.Trigger aria-pressed={!!selected}>
          {selected?.label ?? 'Ещё'}<ChevronDown size={16}/>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content className="st-view-menu" align="end" sideOffset={6} collisionPadding={10}>
            {more.map(({id,label,icon:Icon}) =>
              <Menu.Item key={id} onSelect={() => onChange(id)} data-active={id === view}>
                <Icon size={17}/>{label}
              </Menu.Item>)}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </nav>
  );
}
