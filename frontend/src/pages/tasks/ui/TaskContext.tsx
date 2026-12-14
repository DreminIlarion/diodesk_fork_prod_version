import { Link } from 'react-router-dom';
import { ArrowUpRight, FolderOpen, Milestone, Ticket } from 'lucide-react';
import type { useDetailModel } from '../model/useDetailModel';

export function TaskContext({ model }: { model: ReturnType<typeof useDetailModel> }) {
  const { t, projectName, stageName, ticketPath, ticketNo } = model;
  const projectPath = t.project_id ? `/projects/${t.project_id}` : null;
  if (!projectPath && !t.ticket_id && !ticketPath && !t.stage_id) return null;

  const links = [
    projectPath && {
      label: 'Проект', title: projectName || 'Открыть проект', icon: FolderOpen, to: projectPath,
    },
    t.stage_id && {
      label: 'Этап', title: stageName || (projectPath ? 'Открыть этап' : 'Проект недоступен'),
      icon: Milestone, to: projectPath && `${projectPath}/stages?stage_id=${encodeURIComponent(t.stage_id)}`,
    },
    (ticketPath || t.ticket_id) && {
      label: 'Заявка', number: ticketNo,
      title: t.ticket_title || (ticketPath ? 'Открыть заявку' : 'Нет данных о заявке'),
      icon: Ticket, to: ticketPath,
    },
  ];

  return (
    <nav className="task-context" aria-label="Проект, этап и заявка">
      {links.map(item => {
        if (!item) return null;
        const content = (
          <>
            <span><item.icon size={17} />{item.label}{item.to && <ArrowUpRight size={16} />}</span>
            <strong>{item.title}</strong>
            {'number' in item && item.number && <code>#{item.number}</code>}
          </>
        );
        return item.to
          ? <Link key={item.label} to={item.to} state={{ fromTask: true }}>{content}</Link>
          : <div key={item.label}>{content}</div>;
      })}
    </nav>
  );
}
