import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, ArrowDown } from 'lucide-react';
import { ticketsApi } from '@/entities/api/client';
import type { TicketListItem } from '@/entities/types';
import { pagesOf } from '@/shared/lib/pagination';

function shift(d: Date, days: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}
function label(d: Date) {
  return d.toLocaleDateString('ru-RU', { day:'numeric', month:'short' });
}

export function ActivityChart({onPick, selected}: {
  onPick: (date:Date | null) => void;
  selected: Date | null;
}) {
  const [length, setLength] = useState(7);
  const [offset, setOffset] = useState(0);
  const [retry, refresh] = useState(0);
  const [hover, setHover] = useState<number>();
  const [data, setData] = useState<TicketListItem[] | null>();
  const end = shift(new Date(), -offset);
  const start = shift(end, 1-length);
  const after = start.toISOString();
  const before = new Date(shift(end,1).getTime()-1).toISOString();
  useEffect(() => {
    let live = true;
    setData(undefined);
    async function load() {
      const rows: TicketListItem[] = [];
      for await (const batch of pagesOf<TicketListItem>((page,size) =>
        ticketsApi.getAll(page,size,{ created_after:after, created_before:before }))) {
        if (!live) return;
        rows.push(...batch);
      }
      if (live) setData(rows);
    }
    load().catch(() => { if (live) setData(null); });
    return () => { live = false; };
  },[after,before,retry]);

  const days = Array.from({length}, (_,i) => ({date:shift(start,i),total:0,done:0}));
  const index = new Map(days.map(d => [d.date.getTime(),d]));
  for (const ticket of data ?? []) {
    const day = index.get(shift(new Date(ticket.created_at),0).getTime());
    if (!day) continue;
    day.total++;
    if (['resolved','closed'].includes(ticket.status)) day.done++;
  }
  const max = Math.max(1,...days.map(d => d.total));
  const sum = days.reduce((s,d) => s+d.total,0);
  const done = days.reduce((s,d) => s+d.done,0);
  const current = days[hover ?? -1] ?? (selected && index.get(selected.getTime()));
  function move(next:number, span = length) {
    setOffset(Math.max(0,next));
    setLength(span);
    setHover(undefined);
    if (selected) onPick(null);
  }

  return <section className="activity" aria-label="Динамика заявок">
    <div className="work-row">
      <h2>Поступление заявок</h2>
      <div className="periods">{[7,14,30].map(n =>
        <button key={n} aria-pressed={length===n} onClick={() => move(0,n)}>{n} дней</button>)}</div>
    </div>
    <div className="date-nav">
      <button aria-label="Предыдущий период" onClick={()=>move(offset+length)}><ChevronLeft size={17}/></button>
      <span>{label(start)} — {label(end)} {end.getFullYear()}</span>
      <button aria-label="Следующий период" disabled={!offset} onClick={()=>move(offset-length)}><ChevronRight size={17}/></button>
      {!!offset && <button onClick={()=>move(0)}>Сегодня</button>}
    </div>
    {data == null ? <div className="chart-message">{data===null
      ? <button onClick={()=>refresh(x=>x+1)}>Не удалось загрузить. Повторить</button> : 'Загружаем данные…'}</div> :
    <>
      <div className="chart-numbers">
        <b>{sum}</b> создано <span/><b>{done}</b> решено или закрыто из них
      </div>
      <div className="day-bars" data-span={length} onMouseLeave={()=>setHover(undefined)}>
        {days.map(({date,total,done},i) =>
          <button key={date.getTime()} aria-label={label(date)+'. Создано '+total+', из них решено или закрыто '+done}
            onMouseEnter={()=>setHover(i)} onFocus={()=>setHover(i)} onBlur={()=>setHover(undefined)}
            aria-pressed={selected?.getTime()===date.getTime()}
            onClick={()=>onPick(selected?.getTime()===date.getTime()?null:date)}>
            <span className="bar-track">
              <span className="bar-fill" style={{height:100*total/max+'%'}}>
                {length===7 && <b>{total}</b>}
                <span style={{height:total ? 100*done/total+'%' : 0}}/>
              </span>
            </span>
            <small>{length===7 ? date.toLocaleDateString('ru-RU',{weekday:'short'}) :
              (i % (length===14 ? 2 : 5)===0 || i===length-1 ? date.getDate() : '')}</small>
          </button>)}
      </div>
      <div className="chart-note">{current ? <><ArrowDown size={16}/>{label(current.date)} · создано {current.total} · решено или закрыто {current.done}</>
        : <><CalendarDays size={16}/>{sum ? 'Выберите день, чтобы увидеть заявки ниже' : 'Новых заявок нет. Попробуйте предыдущий период.'}</>}</div>
    </>}
  </section>;
}
