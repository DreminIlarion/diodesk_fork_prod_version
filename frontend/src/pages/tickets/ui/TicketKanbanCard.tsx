import { TicketRow, type RowProps } from './TicketRow';

export function TicketKanbanCard(props:RowProps) {
  return <TicketRow {...props} board/>;
}
