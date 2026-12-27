import { Flag, MessageSquare } from 'lucide-react';
import { getStatusColor, getPriorityColor, getTypeColor, PRIORITY_LABELS, STATUS_LABELS, TICKET_TYPES } from '../presentation';
import './ticketBadge.css';

type Props = { kind: 'type' | 'priority' | 'status'; value: string; compact?: boolean };

export function TicketBadge({kind,value,compact}: Props) {
  if (kind==='status' && value==='cancelled') value='canceled';
  const size = compact ? 14 : 16;
  const type = kind==='type' ? TICKET_TYPES.find(item=>item.value===value) : undefined;
  const Icon = type?.icon ?? MessageSquare;
  const color = kind==='status' ? getStatusColor(value) : kind==='priority' ? getPriorityColor(value) : getTypeColor(value);
  const label = kind==='status' ? STATUS_LABELS[value] : kind==='priority' ? PRIORITY_LABELS[value] : type?.label;
  return <span className={'ticket-badge '+color} data-compact={compact} data-kind={kind} data-status={kind==='status'?value:undefined}>
    {kind==='status' ? <i aria-hidden="true"/> : kind==='priority' ? <Flag size={size}/> : <Icon size={size}/>}
    {label ?? value}
  </span>;
}
