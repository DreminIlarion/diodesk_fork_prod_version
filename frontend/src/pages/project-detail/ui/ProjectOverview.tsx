import { Link } from 'react-router-dom';
import { FileText, ChevronDown, Milestone, Ticket, ArrowUpRight, Check, Pause, SkipForward } from 'lucide-react';
import type { Project, ProjectStageResponse } from '@/entities/types';
import type { useProjectDetailModel } from '../model/useProjectDetailModel';
import { TICKET_STATUS_LABELS } from '../model/config';
import { fmtDate } from '../lib/helpers';

const labels: Record<ProjectStageResponse['status'], string> = {
  planned: 'Запланирован',
  active: 'В работе',
  completed: 'Завершён',
  on_hold: 'На паузе',
  skipped: 'Пропущен',
};
function dates(stage: ProjectStageResponse) {
  const { planned_start: start, planned_end: end } = stage;
  if (start && end) return fmtDate(start) + ' — ' + fmtDate(end);
  if (start) return 'Начало · ' + fmtDate(start);
  return end ? 'До ' + fmtDate(end) : 'Сроки не указаны';
}

export function ProjectOverview({
  model,
}: {
  model: ReturnType<typeof useProjectDetailModel> & { project: Project };
}) {
  const { project, stages, projectTickets, setActiveTab, loadingTickets } = model;
  const ordered = [...stages].sort((a, b) => a.execution_order - b.execution_order);
  const done = ordered.filter((s) => s.status === 'completed').length;
  const tickets = [...projectTickets].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  return (
    <div className="pd-stack">
      {project.description && (
        <section className="pd-panel">
          <h2><FileText size={20} />Описание проекта</h2>
          <p className="whitespace-pre-wrap">{project.description}</p>
        </section>
      )}
      <section className="pd-panel">
        <div className="pd-between">
          <h2><Milestone size={20} />Этапы проекта</h2>
          <Link state={{ fromProject: true }} to={`/projects/${project.id}/stages`}>
            Все этапы <ArrowUpRight size={15} />
          </Link>
        </div>
        {!ordered.length ? (
          <p>Этапы пока не добавлены</p>
        ) : (
          <>
            <div className="pd-meter">
              <progress value={done} max={ordered.length} />
              <small>
                Завершено {done} из {ordered.length}
              </small>
            </div>
            <ol className="pd-phases">
              {ordered.map((s, i) => (
                <li data-phase={s.status} key={s.id}>
                  <span>
                    {s.status === 'completed' ? (
                      <Check size={15} />
                    ) : s.status === 'on_hold' ? (
                      <Pause size={13} />
                    ) : s.status === 'skipped' ? (
                      <SkipForward size={14} />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <div>
                    <strong><Link className="hover:underline underline-offset-4" state={{ fromProject: true }} to={`/projects/${project.id}/stages?stage_id=${s.id}`}>{s.name} <ArrowUpRight size={14} className="inline opacity-60"/></Link></strong>
                    <small>{dates(s)}</small>
                  </div>
                  <small className={s.is_overdue ? 'pd-late' : ''}>
                    {labels[s.status]}
                    {s.is_overdue && ' · Просрочен'}
                  </small>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
      {!!tickets.length && !loadingTickets && (
        <details className="pd-panel pd-recent">
          <summary><Ticket size={19}/>Последние заявки <ChevronDown size={17}/></summary>
          <div className="pd-between">
            <button onClick={() => setActiveTab('tickets')}>
              Все заявки <ArrowUpRight size={15} />
            </button>
          </div>
          {tickets.map((t) => (
            <Link className="pd-ticket" key={t.id} to={`/tickets/${t.number}`}>
              <div>
                <strong>{t.title}</strong>
                <small>
                  {t.number} · {fmtDate(t.created_at)}
                </small>
              </div>
              <span className={`pd-badge ${model.statusClass(t.status)}`}>{TICKET_STATUS_LABELS[t.status] ?? t.status}</span>
            </Link>
          ))}
        </details>
      )}
    </div>
  );
}
