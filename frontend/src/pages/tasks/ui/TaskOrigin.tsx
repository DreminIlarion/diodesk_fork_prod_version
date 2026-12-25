import { Link } from 'react-router-dom';
import type { TaskViewItem } from '../model/types';
import { getTaskTicketNumber } from '../lib/taskUtils';
import './taskOrigin.css';

export function TaskOrigin({task}: {task: TaskViewItem}) {
  const project = task.project?.name || task.project_name;
  const number = task.source_ticket?.number || getTaskTicketNumber(task);
  const title = task.source_ticket?.title || task.ticket_title;
  const ticket = [number && '#' + number, title].filter(Boolean).join(' · ');
  const targets: Record<string,string | undefined> = {
    Проект: task.project_id ? '/projects/'+task.project_id : undefined,
    Этап: task.project_id && task.stage_id ? '/projects/'+task.project_id+'/stages?stage_id='+task.stage_id : undefined,
    Заявка: number ? '/tickets/'+encodeURIComponent(number) : undefined,
  };
  const fields = [
    ['Проект', project || (task.project_id && 'Название недоступно')],
    ['Этап', task.stage_name || (task.stage_id && 'Название недоступно')],
    ['Заявка', ticket || (task.ticket_id && 'Номер недоступен')],
  ].filter((field): field is [string,string] => !!field[1]);

  if (!fields.length) return <span className="task-no-origin">Без проекта и заявки</span>;
  return <dl className="task-origin">
    {fields.map(([label,value]) => <div key={label}>
      <dt>{label}</dt><dd title={value}>{targets[label] ?
        <Link draggable={false} to={targets[label]} state={{fromTaskBoard:true}}
          onClick={event=>event.stopPropagation()} className="hover:underline focus-visible:underline">{value}</Link> : value}</dd>
    </div>)}
  </dl>;
}
