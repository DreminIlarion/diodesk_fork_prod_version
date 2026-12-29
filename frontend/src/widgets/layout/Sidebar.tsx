import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Settings2, X } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { navigation } from './navigation';

function Navigation({ close, compact }: { close?: () => void; compact?: boolean }) {
  const { user } = useAuthStore();
  const { pathname } = useLocation();
  const items = navigation(user);
  const management = 'Управление';
  const managing = items.some(item => item.group === management &&
    (pathname === item.to || pathname.startsWith(item.to + '/')));
  const storageKey = 'desk-management-' + (user?.id || user?.user_id);
  const [expanded, setExpanded] = useState(() => {
    try { return localStorage.getItem(storageKey) === '1'; } catch { return false; }
  });
  const toggle = () => {
    setExpanded(!expanded);
    try { localStorage.setItem(storageKey, expanded ? '0' : '1'); } catch { /* session only */ }
  };
  return <>
    <div className="shell-brand">
      <NavLink to="/dashboard" aria-label="DIO Desk — главная" onClick={close}>
        <img src="/images/services/dios-logo.png" alt=""/><span>DIO Desk</span>
      </NavLink>
      {close && <button className="shell-tool" onClick={close} aria-label="Закрыть меню"><X size={20}/></button>}
    </div>
    <nav className="shell-nav" aria-label="Основное меню">
      {Array.from(new Set(items.map(item => item.group))).map(group => {
        const fold = group === management && !compact;
        const show = !fold || managing || expanded;
        return <section key={group} aria-label={group}>
          {fold && !managing ? (
            <button type="button" className="shell-fold" aria-expanded={expanded} onClick={toggle}>
              <Settings2 size={19}/>{group}<ChevronDown size={16}/>
            </button>
          ) : <div className="shell-caption">{group}</div>}
          {show && items.filter(item => item.group === group).map(({to,icon:Icon,label}) =>
            <NavLink key={to} to={to} onClick={close} title={label} aria-label={label}>
              <Icon size={19} strokeWidth={1.8}/><span>{label}</span>
            </NavLink>)}
        </section>;
      })}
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
    <aside className="shell-side" data-compact={collapsed}><Navigation compact={collapsed}/></aside>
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
