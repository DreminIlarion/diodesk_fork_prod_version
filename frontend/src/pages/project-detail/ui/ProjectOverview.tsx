import { Link } from 'react-router-dom';
import { FileText, ChevronDown, Milestone, Ticket, ArrowUpRight, Check, Pause, SkipForward } from 'lucide-react';
import type { Project, ProjectStageResponse } from '@/entities/types';
import type { useProjectDetailModel } from '../model/useProjectDetailModel';
import { TicketBadge } from '@/entities/ticket/ui/TicketBadge';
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
  const tasks=model.projectTasks;
  const base='/projects/'+project.id+'/stages';
  const ordered = [...stages].sort((a, b) => a.execution_order - b.execution_order);
  const done = ordered.filter((s) => s.status === 'completed').length;
  const tickets = [...projectTickets].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  return (
    <div className="pd-stack">
      {project.description?.trim() && (
        <section className="pd-panel">
          <h2><FileText size={20}/>Описание проекта</h2>
          <div className="mt-3 whitespace-pre-wrap text-base leading-7 [overflow-wrap:anywhere]">{project.description}</div>
        </section>
      )}
      <nav className="ph-summary" aria-label="Связи проекта">
        <Link state={{fromProject:true}} to={base}><Milestone size={18}/>Этапы
          <strong>{done} из {ordered.length}</strong><small>Завершено</small></Link>
        {model.showTasks && <Link state={{fromProject:true}} to={'/tasks?project_id='+project.id}>
          <Check size={18}/>Задачи<strong>{tasks?tasks.filter(t=>t.status==='done').length+' из '+tasks.length:'—'}</strong>
          <small>{model.tasksError?'Ошибка загрузки':tasks?'Выполнено':'Загрузка…'}</small></Link>}
        <button onClick={()=>setActiveTab('tickets')}><Ticket size={18}/>Заявки
          <strong>{loadingTickets?'…':projectTickets.length}</strong><small>Все заявки проекта</small></button>
      </nav>
      <section className="pd-panel">
        <div className="pd-between">
          <h2><Milestone size={20} />Ход проекта</h2>
          {model.showTasks && !!ordered.length && <Link state={{fromProject:true}} to={base+'?view=records&type=gantt'}>Гант <ArrowUpRight size={15}/></Link>}
          <Link state={{ fromProject: true }} to={`/projects/${project.id}/stages`}>
            Все этапы <ArrowUpRight size={15} />
          </Link>
        </div>
        {!ordered.length ? (
          <p>Этапы пока не добавлены</p>
        ) : (
          <>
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
                    {model.showTasks && <div className="ph-relations">
                      <Link state={{fromProject:true}} to={base+'?view=records&scope='+s.id+'&type=list'}>
                        Задачи · {tasks?tasks.filter(t=>t.stage_id===s.id).length:'—'}
                      </Link>
                      <Link state={{fromProject:true}} to={base+'?view=records&scope='+s.id+'&type=tickets'}>
                        Заявки · {loadingTickets?'…':projectTickets.filter(t=>t.stage_id===s.id).length}
                      </Link>
                    </div>}
                  </div>
                  <small className={s.is_overdue ? 'pd-late' : ''}>
                    {labels[s.status]}
                    {s.is_overdue && ' · Просрочен'}
                  </small>
                </li>
              ))}
            </ol>
            {model.showTasks && ((tasks?.some(t=>!t.stage_id))||projectTickets.some(t=>!t.stage_id)) &&
              <div className="ph-unassigned">Без этапа
                <Link state={{fromProject:true}} to={base+'?view=records&scope=unassigned&type=list'}>Задачи · {tasks?.filter(t=>!t.stage_id).length??'—'}</Link>
                <Link state={{fromProject:true}} to={base+'?view=records&scope=unassigned&type=tickets'}>Заявки · {projectTickets.filter(t=>!t.stage_id).length}</Link>
              </div>}

          </>
        )}
      </section>
      {!!tickets.length && !loadingTickets && (
        <details open className="pd-panel pd-recent">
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
              <TicketBadge kind="status" value={t.status} compact/>
            </Link>
          ))}
        </details>
      )}
    </div>
  );
}
