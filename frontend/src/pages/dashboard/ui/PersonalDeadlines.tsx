import { Link } from 'react-router-dom';
import { useTaskPages } from '@/entities/task/useTaskPages';
import { useEntryState } from '@/shared/hooks/useEntryState';

export function PersonalDeadlines() {
  const board = useTaskPages({type:'my'},{size:20},true,true);
  const [selected,select] = useEntryState('home-deadline',-1);
  const now = new Date();
  const day = Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
  const tasks = board.data?.pages.flatMap(page=>page.columns.flatMap(col=>col.tasks.items))
    .filter(t=>t.due_date && !['done','cancelled'].includes(t.status))
    .map(t=>({...t,days:(Date.parse(t.due_date!.slice(0,10))-day)/86400000}))
    .filter(t=>t.days<=7).sort((a,b)=>a.days-b.days) ?? [];
  const groups = [tasks.filter(t=>t.days<0),tasks.filter(t=>!t.days),tasks.filter(t=>t.days>0)];
  const items = groups[selected] || tasks;
  return <section className="hd-panel">
    <header><h2>Мои сроки</h2><Link to="/tasks?view=list">Все задачи</Link></header>
    {board.isError ? <button onClick={()=>void board.refetch()}>Повторить загрузку задач</button> :
      board.isPending || board.hasNextPage ? <p>Проверяем сроки…</p> : !tasks.length ?
      <p>Нет просроченных задач и сроков на ближайшие 7 дней.</p> : <>
      <div className="hd-days">{['Просрочено','Сегодня','Далее 7 дней'].map((title,i)=>
        <button key={title} aria-pressed={i===selected} onClick={()=>select(i===selected?-1:i)}>
          <b>{groups[i].length}</b>{title}
          <i><i style={{width:groups[i].length/Math.max(...groups.map(g=>g.length))*100+'%'}}/></i>
        </button>)}</div>
      {!items.length && <p>В этой группе нет задач.</p>}
      {items.slice(0,3).map(t=><Link className="hd-mini" state={{fromDashboard:true}} key={t.id} to={'/tasks/'+t.id}>
        <span>{t.title}<small>{t.project?.name || t.number}</small></span>
        <b className={t.days<0?'hd-warn':''}>{t.days===0?'Сегодня':new Date(t.due_date!.slice(0,10)+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</b>
      </Link>)}
      {items.length>5 && <small>Показаны ближайшие 5 из {items.length}</small>}
    </>}
  </section>;
}
