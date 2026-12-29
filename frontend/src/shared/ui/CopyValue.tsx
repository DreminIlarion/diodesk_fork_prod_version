import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Check, Copy, AlertCircle } from 'lucide-react';

async function copyText(value:string) {
  try {
    await navigator.clipboard.writeText(value);
    return;
  } catch {
    // Clipboard API may be unavailable over HTTP on a local network.
    const input = document.createElement('textarea');
    input.value = value;
    input.style.cssText = 'position:fixed;left:-10000px;top:0';
    const previous = document.activeElement;
    (previous?.closest('dialog') ?? document.body).appendChild(input);
    try {
      input.select();
      if (!document.execCommand('copy')) throw new Error();
    } finally {
      input.remove();
      if (previous instanceof HTMLElement) previous.focus({preventScroll:true});
    }
  }
}

export function CopyValue({value,children,className='',label:caption,icon}:{value:string;icon?:ReactNode;label?:string;children?:ReactNode;className?:string}) {
  const [state,set] = useState<'idle'|'done'|'error'>('idle');
  useEffect(()=>{
    if (state==='idle') return;
    const timer=setTimeout(()=>set('idle'),1800);
    return ()=>clearTimeout(timer);
  },[state]);
  const label=state==='done'?'Скопировано':state==='error'?'Не удалось скопировать':caption||'Скопировать '+value;
  return <button type="button" className={'copy-value '+(children ? 'copy-labeled ' : 'copy-icon ')+className} title={label} aria-label={label}
    onClick={async e=>{e.stopPropagation();try {await copyText(value);set('done')} catch {set('error')}}}>
    {children && <span className="copy-label">{children}</span>}
    <span className="copy-symbol">{state==='done'?<Check size={16} className="copy-ok"/>:state==='error'?<AlertCircle size={16} className="text-red-500"/>:icon ?? <Copy size={15}/>}</span>
    <span className="sr-only" role="status">{state!=='idle'?label:''}</span>
  </button>
}

export function CopyField({value, children}:{value:string; children?:ReactNode}) {
  return <span className="copy-channel"><span className="copy-text">{children ?? value}</span><CopyValue value={value}/></span>;
}

export function ContactLink(props:ComponentProps<'a'>) {
  const value = props.href?.replace(/^(mailto:|tel:)/,'').split('?')[0];
  return <span className="copy-channel"><a {...props}/>{value && <CopyValue value={value}/>}</span>;
}
