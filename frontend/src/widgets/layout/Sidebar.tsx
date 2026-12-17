import * as Dialog from '@radix-ui/react-dialog';
import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { navigation } from './navigation';

function Navigation({ close }: { close?: () => void }) {
  const { user } = useAuthStore();
  const { unreadCount } = useNotifications();
  const items = navigation(user);
  return <>
    <div className="shell-brand">
      <NavLink to="/dashboard" aria-label="DIO Desk — главная" onClick={close}>
        <img src="/images/services/dios-logo.png" alt=""/><span>DIO Desk</span>
      </NavLink>
      {close && <button className="shell-tool" onClick={close} aria-label="Закрыть меню"><X size={20}/></button>}
    </div>
    <nav className="shell-nav" aria-label="Основное меню">
      {Array.from(new Set(items.map(item => item.group))).map(group =>
        <section key={group} aria-label={group}>
          <div className="shell-caption">{group}</div>
          {items.filter(item => item.group === group).map(({to,icon:Icon,label}) => {
            const count = to === '/notifications' ? unreadCount : 0;
            return <NavLink key={to} to={to} onClick={close} title={label}
              aria-label={count ? label + ', непрочитанных ' + count : label}>
              <Icon size={20} strokeWidth={1.8}/><span>{label}</span>
              {count > 0 && <b>{count > 99 ? '99+' : count}</b>}
            </NavLink>;
          })}
        </section>)}
    </nav>
  </>;
}

export default function Sidebar({isOpen, onClose, collapsed}: {
  isOpen:boolean; onClose:()=>void; collapsed:boolean;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const desktop = matchMedia('(min-width:1024px)');
    desktop.addEventListener('change',onClose);
    return () => desktop.removeEventListener('change',onClose);
  },[isOpen,onClose]);
  return <>
    <aside className="shell-side" data-compact={collapsed}><Navigation/></aside>
    <Dialog.Root open={isOpen} onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="shell-cover"/>
        <Dialog.Content className="shell-drawer" aria-describedby={undefined}
          onCloseAutoFocus={event => {
            event.preventDefault();
            document.getElementById('shell-toggle')?.focus();
          }}>
          <Dialog.Title className="sr-only">Меню DIO Desk</Dialog.Title>
          <Navigation close={onClose}/>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
