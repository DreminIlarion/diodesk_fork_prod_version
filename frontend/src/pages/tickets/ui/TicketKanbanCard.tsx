import { Link } from 'react-router-dom';
import { Paperclip } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
import type { TicketListItem } from '@/entities/types';
import { formatDate, toShortName } from '../lib/helpers';
import { TicketActions } from './TicketActions';
import './ticketBoard.css';

function Participant({ label, person, viewer, empty }: {
  label: string;
  person: TicketListItem['reporter'];
  viewer?: string;
  empty: string;
}) {
  const name = person?.full_name?.trim() || person?.username || person?.email;
  return <div>
    <dt>{label}</dt>
    <dd title={name || empty} data-muted={!name}>
      {name ? (viewer === person?.id ? 'Вы' : toShortName(name)) : empty}
    </dd>
  </div>;
}

export function TicketKanbanCard({ticket:t, onNavigate}: {
  ticket: TicketListItem;
  onNavigate: (id: string) => void;
}) {
  const viewer = useAuthStore(s => s.user?.id || s.user?.user_id);
  const company = t.counterparty?.name || (t.counterparty_id || t.project ? 'Не указан' : 'Внутренняя заявка');
  const project = t.project?.name || t.project?.key;
  const title = t.title.replace(/^\[Поддержка DIO Desk\] /, '') || t.title;
  return <article className="tb-ticket" data-priority={t.priority}>
    <Link to={'/tickets/'+t.number} onClick={()=>onNavigate(t.id)}>
      <div className="tb-ref">
        <span title={t.number}>#{t.number}</span>
        {t.has_attachments && <Paperclip size={14} aria-label="Есть вложения"/>}
        <time dateTime={t.created_at} title={new Date(t.created_at).toLocaleString('ru-RU')}>{formatDate(t.created_at)}</time>
      </div>
      <strong className="tb-title" title={t.title}>{title}</strong>
      <dl className="tb-context">
        <div><dt>Контрагент</dt><dd title={company}>{company}</dd></div>
        <div><dt>Проект</dt><dd title={project} data-muted={!project}>{project || 'Без проекта'}</dd></div>
      </dl>
      <dl className="tb-team">
        <Participant label="Инициатор" person={t.reporter} viewer={viewer} empty="Не указан"/>
        <Participant label="Исполнитель" person={t.assignee} viewer={viewer} empty="Не назначен"/>
      </dl>
      <div className="tb-badges">
        <TicketBadge kind="type" value={t.type} compact/>
        <TicketBadge kind="priority" value={t.priority} compact/>
      </div>
    </Link>
    <div className="tb-actions"><TicketActions ticket={t}/></div>
  </article>;
}
