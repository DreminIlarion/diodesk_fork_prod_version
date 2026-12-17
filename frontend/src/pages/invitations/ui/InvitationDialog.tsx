import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function InvitationDialog({ title, children, busy, close, action }: {
  title: string; children: ReactNode; busy: boolean; close: () => void; action: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>('input[type=email]')?.focus();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="iv-dialog" aria-label={title}
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <header><h2>{title}</h2><button className="iv-icon" aria-label="Закрыть" disabled={busy} onClick={close}><X size={18}/></button></header>
    <div className="iv-body">{children}</div>
    <footer><button disabled={busy} onClick={close}>Отмена</button>{action}</footer>
  </dialog>;
}
