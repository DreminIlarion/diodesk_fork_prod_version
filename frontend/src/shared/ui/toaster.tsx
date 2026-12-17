import * as Toast from '@radix-ui/react-toast';
import { CircleAlert, Check, Info, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useState } from 'react';
import { useToast } from './use-toast';
import './notices.css';

type Notice = ReturnType<typeof useToast>['toasts'][number];

function NoticeCard({ item }: { item: Notice }) {
  const [paused, setPaused] = useState(false);
  const error = item.variant === 'destructive';
  const Icon = error ? CircleAlert : item.variant === 'success' ? Check : Info;
  const duration = item.duration ?? (error ? 7000 : 4500);

  return (
    <Toast.Root className="desk-notice" data-tone={item.variant ?? 'default'}
      open={item.open} onOpenChange={item.onOpenChange} duration={duration}
      type={error ? 'foreground' : 'background'}
      onPause={() => setPaused(true)} onResume={() => setPaused(false)}>
      <span className="notice-mark" aria-hidden><Icon size={20} strokeWidth={2.2}/></span>
      <div className="notice-message">
        {item.title && <Toast.Title className="notice-title">{item.title}</Toast.Title>}
        {item.description && <Toast.Description className="notice-text">{item.description}</Toast.Description>}
        {item.action}
      </div>
      <Toast.Close className="notice-close" aria-label="Закрыть уведомление"><X size={17}/></Toast.Close>
      {Number.isFinite(duration) && <span aria-hidden className="notice-time"
        style={{ animationDuration: duration + 'ms', animationPlayState: paused ? 'paused' : 'running' }}/>}
    </Toast.Root>
  );
}

export function Toaster() {
  const { toasts } = useToast();
  return createPortal(
    <Toast.Provider label="Уведомление" swipeDirection="right">
      {toasts.map(item => <NoticeCard key={item.id} item={item}/>)}
      <Toast.Viewport className="desk-notices" label="Уведомления ({hotkey})"/>
    </Toast.Provider>,
    document.body,
  );
}
