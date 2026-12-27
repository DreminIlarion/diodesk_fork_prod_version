import { FolderOpen, Plus, Search, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import { ActionLink } from '@/shared/ui/ActionButton';
import { useEntryState } from '@/shared/hooks/useEntryState';
import type { useCounterpartyDetailModel } from '../model/useCounterpartyDetailModel';
import { PROJECT_STATUS_LABELS } from '../model/config';

type Model = ReturnType<typeof useCounterpartyDetailModel>;
type Person = Model['tickets'][number]['assignee'];
const person = (p: Person) => p?.full_name || p?.username || p?.email;

export function CounterpartyWork({model, mode}: {model: Model; mode: 'projects' | 'tickets'}) {
  const {projects, tickets, id, fmtDateShort} = model;
  const [query, setQuery] = useEntryState('company-'+id+mode, '');
  const match = (...values: unknown[]) => values.join(' ').toLowerCase().includes(query.trim().toLowerCase());
  const isProject = mode === 'projects';
  const counts = new Map<string, number>();
  for (const ticket of tickets) {
    const key = ticket.project_id ?? ticket.project?.id;
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const cards = isProject ? projects.filter(p=>match(p.key,p.name,p.description)).map(p=>
    <Link className="cp-record" key={p.id} state={{fromCounterparty:true}} to={'/projects/'+p.id}>
      <div className="cp-meta">
        <span className="cp-folder"><FolderOpen size={17}/>{p.key}</span>
        <span className="cp-state" data-active={p.status==='active'}>{PROJECT_STATUS_LABELS[p.status] ?? p.status}</span>
        <ArrowUpRight size={17}/>
      </div>
      <h3>{p.name}</h3>
      {p.description && <p className="line-clamp-2">{p.description}</p>}
      <footer>Заявки <b>{counts.get(p.id) ?? 0}</b></footer>
    </Link>
  ) : tickets.filter(t=>match('#'+t.number,t.title,t.project?.name,person(t.assignee),person(t.reporter))).map(t=>
    <Link className="cp-record" key={t.id} to={'/tickets/'+t.number}>
      <div className="cp-meta"><b>#{t.number}</b><time>{fmtDateShort(t.created_at)}</time>
        <TicketBadge kind="status" value={t.status} compact/>
        <TicketBadge kind="priority" value={t.priority} compact/>
      </div>
      <h3>{t.title}</h3>
      {t.project && <p className="flex items-center gap-2"><FolderOpen className="shrink-0" size={15}/>{t.project.name}</p>}
      <footer>
        {person(t.reporter) && <span>Инициатор <b>{person(t.reporter)}</b></span>}
        <span>Исполнитель <b>{person(t.assignee) || 'Не назначен'}</b></span>
      </footer>
    </Link>
  );
  return <section className="cp-work">
    <div className="cp-tools">
      <label data-control=""><Search size={17}/><input data-embedded="" type="search" value={query} onChange={e=>setQuery(e.target.value)}
        aria-label={isProject?'Поиск проектов':'Поиск заявок'} placeholder={isProject?'Название или код проекта':'Номер, тема, проект или сотрудник'}/></label>
      <ActionLink state={isProject?{projectOrigin:'counterparty'}:{ticketOrigin:true}} to={'/'+mode+'/new?counterparty_id='+id}>
        <Plus size={16}/>{isProject?'Создать проект':'Создать заявку'}
      </ActionLink>
    </div>
    <div className={isProject?'cp-portfolio':'cp-feed'}>{cards}</div>
    {!cards.length && <p className="text-center py-8">{query.trim()?'Совпадений нет':isProject?'Проектов пока нет':'Заявок пока нет'}</p>}
  </section>;
}
