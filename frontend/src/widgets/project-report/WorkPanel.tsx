import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronRight,X} from 'lucide-react';
import {breakdown,duration,total,type Group,type WorkRow} from './reportModel';
import './workPanel.css';

const groups:Record<Group,string>={agent:'Исполнители',reporter:'Инициаторы',project:'Проекты',status:'Статусы'};
type Props={rows:WorkRow[];tasks?:boolean;client?:boolean;single?:boolean};

export function WorkPanel({rows,tasks,client,single}:Props){
  const [key,setKey]=useState<Group>(client?'status':'agent');
  const [expanded,expand]=useState(false);
  const [detail,show]=useState<{label:string;items:WorkRow[]}>();
  const [search,find]=useState('');
  const dialog=useRef<HTMLDialogElement>(null);
  function open(label:string,items:WorkRow[]){
    show({label,items});find('');
    dialog.current?.showModal();
    dialog.current?.scrollTo(0,0);
  }
  const active=rows.filter(r=>r.active);
  const risk=active.filter(r=>r.late);
  const urgent=risk.filter(r=>!r.agentId);
  const free=active.filter(r=>!r.agentId);
  const waiting=rows.filter(r=>r.waiting);
  const approved=rows.filter(r=>r.approved);
  const done=rows.filter(r=>r.done);
  const cards:[string,WorkRow[],string?][]=[
    [tasks?'Все задачи':'Все заявки',rows],['Открыто',active],
    [tasks?'На проверке':'На согласовании',waiting,'pending'],
    ...(tasks?[]:[['Согласовано',approved] as [string,WorkRow[]]]),
    [tasks?'Выполнено':'Решено и закрыто',done,'done'],
    [client?'Ожидают ответа':'Без исполнителя',client?active.filter(r=>r.reply):free],
    [tasks?'Просрочено':'Без обновлений ≥ 3 дней',risk,'risk']
  ];
  const buckets=breakdown(rows,key);
  const max=Math.max(1,...buckets.map(b=>b.items.length));
  const plan=rows.filter(r=>r.plan!=null);
  const estimate=plan.reduce((s,r)=>s+(r.plan??0),0);
  const visible=detail?.items.filter(r=>[r.number,r.title,r.reporter,r.agent,r.status,r.ticket?.number].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="wp">
    <div className="wp-cards">{cards.map(([label,items,tone])=>
      <button key={label} disabled={!items.length} data-tone={tone} onClick={()=>open(label,items)}>
        <span>{label}</span><strong>{items.length}</strong>{!!items.length&&<ChevronRight size={15}/>}
      </button>)}</div>
    {tasks && !!urgent.length && <button className="wp-urgent" onClick={()=>open('Просрочено без исполнителя',urgent)}>
      Просрочено без исполнителя · {urgent.length} <ChevronRight size={16}/>
    </button>}
    {tasks && <div className="wp-time">
      <button onClick={()=>open('Время по задачам',rows)}>Затрачено <b>{duration(total(rows))}</b></button>
      <button onClick={()=>open('Задачи с оценкой',plan)}>План по оценённым <b>{duration(estimate)}</b></button>
      <button onClick={()=>open('Без оценки',rows.filter(r=>r.plan==null))}>Без оценки <b>{rows.length-plan.length}</b></button>
      <button onClick={()=>open('Сверх оценки',plan.filter(r=>r.time>r.plan!))}>Сверх оценки <b>{duration(plan.reduce((s,r)=>s+Math.max(0,r.time-r.plan!),0))}</b></button>
    </div>}
    {!tasks && <p className="wp-note">Согласовано — заявки с зафиксированной датой согласования, включая уже решённые.</p>}
    {!!rows.length && <div className="wp-box">
      <div className="wp-tabs">{(Object.keys(groups) as Group[]).filter(k=>!(single&&k==='project')&&!(client&&k==='agent')).map(k=>
        <button key={k} aria-pressed={key===k} onClick={()=>{setKey(k);expand(false)}}>{tasks&&k==='reporter'?'Инициаторы заявок':groups[k]}</button>)}</div>
      <div className="wp-legend"><span>Открыто</span><span>{tasks?'Выполнено':'Решено и закрыто'}</span><span>Прочее</span></div>
      <div className="wp-scroll"><div className="wp-table">
        <div className="wp-row"><span>{groups[key]}</span><span>Всего</span><span>Открыто</span><span>{tasks?'На проверке':'На согласовании'}</span><span>{tasks?'Просрочено':'Согласовано'}</span><span>{tasks?'Факт':'Решено и закрыто'}</span></div>
        {buckets.slice(0,expanded?undefined:7).map(b=>
          <button key={b.id} className="wp-row" onClick={()=>open(b.label,b.items)}>
            <span>{b.label}<i style={{width:100*b.items.length/max+'%'}}><i style={{width:100*b.active/b.items.length+'%'}}/><i style={{width:100*b.done/b.items.length+'%'}}/></i></span>
            <b>{b.items.length}</b><span>{b.active}</span><span>{b.waiting}</span><span>{tasks?b.late:b.approved}</span><span>{tasks?duration(b.time):b.done}</span>
          </button>)}
      </div></div>
      {buckets.length>7&&<button className="wp-more" onClick={()=>expand(!expanded)}>{expanded?'Свернуть':'Все строки · '+buckets.length}</button>}
    </div>}
    <dialog aria-label={detail?.label||'Подробности'} ref={dialog} onClose={()=>show(undefined)} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div className="wp-detail">
        <div><button aria-label="Закрыть" onClick={()=>dialog.current?.close()}><X size={20}/></button>
          <h3>{detail?.label} · {visible?.length}</h3>
          <input value={search} onChange={e=>find(e.target.value)} placeholder="Номер, название, статус или имя" aria-label="Поиск по выборке"/>
        </div>
        {visible?.map(r=><div key={r.id}>
          <Link to={r.link}>{r.number} · {r.title}</Link>
          <small>{r.status} · {new Date(r.date).toLocaleDateString('ru-RU')} {r.task?' · '+duration(r.time):r.approved?' · Согласовано '+new Date(r.approved).toLocaleDateString('ru-RU'):''}</small>
          <small>{r.task&&!r.ticket?r.reporter:'Инициатор заявки — '+r.reporter} · Исполнитель — {r.agent}</small>
          {r.ticket&&<Link to={'/tickets/'+encodeURIComponent(r.ticket.number)}>Заявка {r.ticket.number} · {r.ticket.title}</Link>}
        </div>)}
        {!visible?.length&&<p>Записей нет</p>}
      </div>
    </dialog>
  </div>;
}
