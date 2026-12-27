import type {TicketListItem} from '@/entities/types';

export function FlowChart({tickets}:{tickets:TicketListItem[]}){
  const end=new Date();
  end.setHours(0,0,0,0);
  end.setDate(end.getDate()+1);
  function offset(days:number){
    const d=new Date(end);
    d.setDate(d.getDate()-days);
    return d;
  }
  const bins=Array.from({length:6},(_,i)=>{
    const from=offset(42-7*i),until=offset(35-7*i);
    const inside=(iso?:string|null)=>!!iso&&Date.parse(iso)>=+from&&Date.parse(iso)<+until;
    return {start:from.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'}),
      created:tickets.filter(t=>inside(t.created_at)).length,
      resolved:tickets.filter(t=>inside(t.resolved_at)).length};
  });
  const peak=Math.max(1,...bins.flatMap(b=>[b.created,b.resolved]));
  return <section className="wp-box pf-trend">
    <h2>Поступило и решено за 6 недель</h2>
    <div className="wp-legend"><span>Поступило · {bins.reduce((n,b)=>n+b.created,0)}</span>
      <span>Решено · {bins.reduce((n,b)=>n+b.resolved,0)}</span></div>
    <div className="pf-chart">{bins.map(b=><div key={b.start}>
      <div>{[b.created,b.resolved].map((n,i)=><i key={i} style={{height:100*n/peak+'%'}}><b>{n}</b></i>)}</div>
      <small>с {b.start}</small>
    </div>)}</div>
  </section>;
}
