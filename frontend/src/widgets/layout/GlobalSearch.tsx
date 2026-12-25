import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ArrowUpRight, X, Ticket, FolderOpen, Layers, ListChecks, Building2, Package } from 'lucide-react';
import { projectDirectory, myProjectDirectory, companyDirectory, ticketDirectory } from '@/entities/api/directories';
import { tasksApi, productsApi } from '@/entities/api/client';
import * as Dialog from '@radix-ui/react-dialog';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { navigation } from './navigation';
import './globalSearch.css';
import { collectPages } from '@/shared/lib/pagination';

const icons:Record<string,typeof Search> = {
  'Заявки': Ticket, 'Проекты': FolderOpen, 'Этапы': Layers,
  'Задачи': ListChecks, 'Контрагенты': Building2, 'Продукты': Package,
};

function Highlight({text,term}:{text:string;term:string}) {
  const pos = text.toLowerCase().indexOf(term);
  if(pos<0) return <>{text}</>;
  return <>{text.slice(0,pos)}<mark>{text.slice(pos,pos+term.length)}</mark>{text.slice(pos+term.length)}</>;
}

type Hit = { title:string; url:string; note?:string };
export function GlobalSearch() {
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState('');
  const location = useLocation();
  useEffect(()=>setOpen(false),[location.key]);
  useEffect(()=>{
    function shortcut(e:KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.code==='KeyK' && !e.altKey) {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[]);
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger className="gs-trigger" aria-label="Поиск по разделам">
      <Search size={18}/><span>Поиск по DIO Desk</span><kbd>Ctrl K</kbd>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="gs-overlay"/>
      <Dialog.Content className="gs-dialog" aria-describedby={undefined}>
        <Dialog.Title className="sr-only">Поиск по DIO Desk</Dialog.Title>
        <SearchBody query={query} setQuery={setQuery}/>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

function SearchBody({query,setQuery}:{query:string;setQuery:(q:string)=>void}) {
  const location = useLocation();
  const user = useAuthStore(s=>s.user);
  const uid = user?.id || user?.user_id || '';
  const staff = canViewTasks(user);
  const source = navigation(user).find(item=>item.to==='/'+location.pathname.split('/')[1]);
  const origin = {fromSearch:source?.label ?? 'Предыдущая страница', searchKey:location.key, scrollY:window.scrollY};
  const [category,choose] = useState('');
  const term = query.trim().replace(/^#/,'').toLowerCase();
  const [value,setValue] = useState('');
  useEffect(()=>{
    const timer = setTimeout(()=>setValue(term),300);
    return ()=>clearTimeout(timer);
  },[term]);
  const enabled = !!uid && term.length>=2 && term===value;
  const feed = useQuery({...ticketDirectory,enabled});
  const tickets = feed.data?.items ?? [];
  const projects = useQuery({...projectDirectory,enabled:enabled && staff});
  const mine = useQuery({...myProjectDirectory(uid),enabled:enabled && !staff});
  const catalog = staff ? projects : mine;
  const companies = useQuery({...companyDirectory,enabled:enabled && staff});
  const tasks = useQuery({
    queryKey:['tasks','home',uid,value], enabled:enabled && staff,
    queryFn:()=>collectPages<{id:string;title:string;number:string}>((page,size)=>
      tasksApi.search(page,size,{op:'$or',filters:['title','number'].map(field=>
        ({field,op:'$ilike',value:'%'+value.replace(/[\\%_]/g,'\\$&')+'%'}))})),
  });
  const products = useQuery({
    queryKey:['products','home',uid,value], enabled:enabled && staff,
    queryFn:({signal})=>collectPages<{id:string;name:string;vendor:string}>((page,size)=>
      productsApi.getProducts({page,size,query:value},signal)),
  });
  const match = (...fields:(string|null|undefined)[]) => fields.some(f=>f?.toLowerCase().includes(term));
  const list = catalog.data?.items ?? [];
  const groups: [string,Hit[]][] = enabled ? [
    ['Заявки',tickets.filter(t=>match(t.title,t.number,t.project?.name,t.counterparty?.name)).map(t=>({
      title:t.title,note:[t.number,t.project?.name].filter(Boolean).join(' · '),url:'/tickets/'+encodeURIComponent(t.number)}))],
    ['Проекты',list.filter(p=>match(p.name,p.key)).map(p=>({title:p.name,note:p.key,url:'/projects/'+p.id}))],
    ['Этапы',list.flatMap(p=>(p.stages ?? []).filter(s=>match(s.name)).map(s=>({
      title:s.name,note:p.name,url:'/projects/'+p.id+'/stages?stage_id='+s.id})))],
  ] : [];
  if (enabled && staff) groups.push(
    ['Задачи',(tasks.data?.items ?? []).map(t=>({title:t.title,note:t.number,url:'/tasks/'+t.id}))],
    ['Контрагенты',(companies.data?.items ?? []).filter(c=>match(c.name)).map(c=>({title:c.name,url:'/counterparties/'+c.id}))],
    ['Продукты',(products.data?.items ?? []).map(p=>({title:p.name,note:p.vendor,url:'/products?q='+encodeURIComponent(p.name)}))],
  );
  const sources = [catalog,...(staff ? [companies,tasks,products] : [])];
  const pending = !enabled || feed.isPending || sources.some(q=>q.isPending);
  const error = feed.isError || sources.some(q=>q.isError);
  const matches = groups.filter(([,rows])=>rows.length);
  const total = matches.reduce((n,[,rows])=>n+rows.length,0);
  const visible = matches.filter(([label])=>!category || category===label);
  const [limit,more] = useState(20);
  function filter(label:string) {choose(label);more(20)}

  function move(e:React.KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowDown','ArrowUp','Enter'].includes(e.key) || e.nativeEvent.isComposing) return;
    const container = e.currentTarget;
    const links = Array.from(container.querySelectorAll<HTMLAnchorElement>('a'));
    const input = container.querySelector('input');
    if(e.key==='Enter') {
      if (e.target===input && term.length>=2 && links.length) {e.preventDefault(); links[0].click()}
      return;
    }
    e.preventDefault();
    const current = links.findIndex(a=>a===e.target);
    const next = current + (e.key==='ArrowDown'?1:-1);
    (links[next] ?? input)?.focus();
  }
  return <div onKeyDown={move}>
    <div className="gs-field">
      <Search size={21}/>
      <input aria-label="Поисковый запрос" value={query} onChange={e=>{setQuery(e.target.value);filter('')}}
        maxLength={150} placeholder="Введите название или номер…" onFocus={e=>e.target.select()}/>
      {query && <button aria-label="Очистить" onClick={e=>{
        setQuery('');filter('');e.currentTarget.parentElement?.querySelector('input')?.focus();
      }}>Очистить</button>}
      <Dialog.Close aria-label="Закрыть поиск"><X size={20}/></Dialog.Close>
    </div>
    {term.length<2 ? <div className="gs-scroll">
      <p>{term?'Введите ещё один символ':'Быстрый переход'}</p>
      <div className="gs-quick">{navigation(user).map(({to,label,icon:Icon})=>
        <Dialog.Close asChild key={to}><Link to={to} replace={false} state={origin}><Icon size={17}/>{label}</Link></Dialog.Close>)}</div>
    </div> : <>
      {total>0 && <div className="gs-tabs">
        <button aria-pressed={!category} onClick={()=>filter('')}>Все · {total}</button>
        {matches.map(([label,rows])=><button key={label} aria-pressed={category===label}
          onClick={()=>filter(label)}>{label} · {rows.length}</button>)}
      </div>}
      <div className="gs-scroll" key={term+category}>
        {pending && <p role="status">Ищем…</p>}
        {enabled && error && <p role="alert">Часть разделов недоступна. Результаты могут быть неполными.</p>}
        {!pending && !error && !total && <p role="status">Совпадений нет. Проверьте номер или название.</p>}
        {visible.map(([label,rows])=>{
          const Icon = icons[label];
          return <section key={label} data-group={label}>
          <div className="gs-group"><strong>{label}<b>{rows.length}</b></strong>
            {!category && rows.length>3 && <button onClick={()=>filter(label)}>Показать все →</button>}
          </div>
          {rows.slice(0,category ? limit : 3).map(hit=>
            <Dialog.Close asChild key={hit.url+hit.title}><Link to={hit.url} replace={false} state={origin}>
              <i><Icon size={18}/></i>
              <span><Highlight text={hit.title} term={term}/>{hit.note && <small><Highlight text={hit.note} term={term}/></small>}</span><ArrowUpRight size={16}/>
            </Link></Dialog.Close>)}
          {category && rows.length>limit && <button onClick={()=>more(limit+20)}>Показать ещё</button>}
        </section>})}
      </div>
    </>}
    <footer><span><kbd>↑</kbd> <kbd>↓</kbd> Выбрать</span><span><kbd>Enter</kbd> Открыть</span><span><kbd>Esc</kbd> Закрыть</span></footer>
  </div>;
}
