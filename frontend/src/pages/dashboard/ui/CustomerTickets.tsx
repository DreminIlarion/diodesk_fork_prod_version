import { useQuery } from '@tanstack/react-query';
import { Inbox, Star, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { feedbacksApi, type Feedback } from '@/entities/api/feedbacks';
import { isCustomerParticipant } from '@/entities/ticket/customer';
import type { TicketListItem } from '@/entities/types';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { collectPages } from '@/shared/lib/pagination';
import { WorkQueue } from './WorkQueue';

type Props = {uid:string; active:TicketListItem[]; tickets:TicketListItem[]};

export function CustomerTickets({uid,active,tickets}:Props) {
  const closed = tickets.filter(t=>t.status==='closed').sort((a,b)=>
    Date.parse(b.closed_at || b.updated_at)-Date.parse(a.closed_at || a.updated_at));
  const [mode,setMode] = useEntryState<'open'|'closed'>('customer-tickets-'+uid,active.length?'open':'closed');
  const [limit,setLimit] = useEntryState('customer-closed-limit-'+uid,5);
  const reviews = useQuery({
    queryKey:['feedbacks','customer-dashboard',uid],
    enabled:!!uid && closed.some(t=>isCustomerParticipant(t,uid)),
    refetchOnMount:'always',
    queryFn:()=>collectPages<Feedback>((page,size)=>feedbacksApi.getAll(page,size,{author_id:uid})),
  });
  const ratings = new Map(reviews.data?.items.filter(f=>f.author_id===uid).map(f=>[f.ticket_id,f.rating]));
  const pending = (t:TicketListItem)=>reviews.isSuccess && isCustomerParticipant(t,uid) && !ratings.has(t.id);
  const waiting = closed.filter(pending);
  const showClosed = mode==='closed' && closed.length>0;
  return <section className="hd-panel hq customer-tickets">
    <header><h2><Inbox/>Мои заявки</h2><Link to="/tickets">Все заявки <ArrowUpRight size={15}/></Link></header>
    <div role="group" aria-label="Мои заявки" className="customer-queue-tabs">
      <button aria-pressed={!showClosed} onClick={()=>setMode('open')}>Открытые {showClosed && <b>{active.length}</b>}</button>
      <button aria-pressed={showClosed} disabled={!closed.length} onClick={()=>setMode('closed')}>Закрытые <b>{closed.length}</b></button>
      {!showClosed && !!waiting.length && <button className="review-needed" onClick={()=>setMode('closed')}><Star size={16}/>Без оценки · {waiting.length}</button>}
    </div>
    {!showClosed ? <WorkQueue uid={uid} tickets={active} staff={false} support={false}/> :
      <>
        {reviews.isError && <button onClick={()=>void reviews.refetch()}>Не удалось загрузить оценки. Повторить</button>}
        {[...waiting,...closed.filter(t=>!pending(t))].slice(0,limit).map(t=>
          <Link className="hq-row" key={t.id} state={{fromDashboard:true}} to={'/tickets/'+encodeURIComponent(t.number)}>
            <span>
              <small>#{t.number}{t.project && ' · '+t.project.name}</small>
              <strong>{t.title}</strong>
              <small>Закрыта{t.closed_at && ' '+new Date(t.closed_at).toLocaleDateString('ru-RU')}</small>
            </span>
            <span className={pending(t)?'review-needed':'hq-action'}>
              {pending(t)?<><Star size={16}/>Оставить отзыв</>:ratings.has(t.id)?'Ваша оценка · '+ratings.get(t.id)+'/5':'Открыть'}
            </span>
          </Link>)}
        {closed.length>5 && <button className="hd-more" onClick={()=>setLimit(limit<closed.length?limit+5:5)}>
          {limit<closed.length?'Показать ещё':'Свернуть'}</button>}
      </>}
  </section>;
}
