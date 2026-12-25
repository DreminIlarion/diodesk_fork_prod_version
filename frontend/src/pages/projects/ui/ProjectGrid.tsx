import { ArrowUpRight, Folder } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Project, ProjectStageResponse } from '@/entities/types';
import { useProjectProgress } from '../model/useProjectProgress';
import './projectGrid.css';

const colors = ['#e69d6e', '#7fb9a4', '#ac9ada', '#b0bc70', '#8caac8', '#cd928b'];
const statuses = {
  active: 'Активен',
  completed: 'Завершён',
  on_hold: 'На паузе',
  archived: 'В архиве',
  cancelled: 'Отменён',
};

type Props = {
  view: "list" | "grid";
  projects: (Project & { stages?: ProjectStageResponse[] })[];
  companies: { id: string; name: string }[];
  showTasks: boolean;
  customerId?: string;
};

export function ProjectGrid({ view, projects, companies, showTasks, customerId }: Props) {
  const { root, counts } = useProjectProgress(projects, showTasks);
  const names = new Map(companies.map((c) => [c.id, c.name]));
  return (
    <div ref={root} className={view === 'grid' ? 'project-grid' : 'project-list'}>
      {view === 'list' && (
        <div className="project-columns" aria-hidden="true">
          <span>Проект</span>
          <span>{customerId ? 'Моя роль' : 'Контрагент'}</span>
          <span>Статус</span>
          <span>Прогресс</span>
          <span>Создан</span>
        </div>
      )}
      {projects.map((project) => {
        const { id, key, name, status, counterparty_id, description } = project;
        const color =
          colors[
            Array.from(key || id).reduce((sum, ch) => (sum * 37 + ch.charCodeAt(0)) % 997, 0) % colors.length
          ];
        const tasks = showTasks ? counts[id] : null;
        const stages = project.stages ?? [];
        const { done, total } = tasks ?? {
          done: stages.filter((s) => s.status === 'completed').length,
          total: stages.length,
        };
        const percent = total ? Math.round((done / total) * 100) : 0;
        const date = new Date(project.created_at).toLocaleDateString('ru-RU');
        const company = names.get(counterparty_id);
        return (
          <article data-project-id={id} className="project-tile" key={id}>
            <div className="project-tile-top">
              <Folder size={26} color={color} strokeWidth={1.7} />
              <span title={`Создан ${date}`}>{key}</span>
              <span data-status={status}>{statuses[status]}</span>
              <ArrowUpRight size={18} />
            </div>
            <h2>
              <Link
                to={`/projects/${id}`}
                title={[description, 'Создан ' + date].filter(Boolean).join(' · ')}
              >
                {name || 'Без названия'}
              </Link>
            </h2>
            <div className="project-company">
              {counterparty_id && !customerId ? (
                <Link to={`/counterparties/${counterparty_id}`}>{company || 'Перейти к контрагенту'}</Link>
              ) : customerId ? (
                project.owner_id === customerId ? (
                  'Владелец'
                ) : (
                  counterparty_id ? 'Проект компании' : 'Участник'
                )
              ) : (
                'Внутренний проект'
              )}
            </div>
            <div className="project-completion">
              {tasks === undefined ? (
                <div role="status" aria-label="Загрузка прогресса" className="project-skeleton" />
              ) : (
                <>
                  <div className="project-track">
                    <div style={{ width: percent + '%' }} />
                  </div>
                  <div className="project-caption">
                    <span>
                      {total
                        ? `Выполнено ${done} из ${total} ${tasks ? 'задач' : 'этапов'}`
                        : tasks
                          ? 'Задач пока нет'
                          : 'Этапов пока нет'}
                    </span>
                    {total > 0 && <strong>{percent}%</strong>}
                  </div>
                </>
              )}
            </div>
            {view === 'list' && <time dateTime={project.created_at}>{date}</time>}
          </article>
        );
      })}
    </div>
  );
}
