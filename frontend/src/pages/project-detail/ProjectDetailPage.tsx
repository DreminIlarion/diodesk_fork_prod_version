import { ActionButton, ActionLink } from '@/shared/ui/ActionButton';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ArrowLeft,
  Building2,
  CalendarDays,
  FolderOpen,
  Users,
  Loader2,
  Archive,
  Plus,
  Ticket,
  ChevronDown,
  Milestone,
  Pencil,
  Layers,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import { ProjectSidebar } from './ui/ProjectSidebar';
import '@/shared/ui/detailPage.css';
import type { Project } from '@/entities/types';
import { useProjectDetailModel } from './model/useProjectDetailModel';
import { PROJECT_STATUS_LABELS, NEXT_STATUSES } from './model/config';
import { type TabType } from './model/types';
import { ProjectTabs } from './ui/ProjectTabs';
import { fmtDateTime } from './lib/helpers';
import { ProjectEditModal } from './ui/ProjectEditModal';
import { ArchiveModal } from './ui/ArchiveModal';
import { AddMembersModal } from './ui/AddMembersModal';

/* ═══════════════════════════════════════════════════════════════
   PROJECT DETAIL PAGE
═══════════════════════════════════════════════════════════════ */
export default function ProjectDetailPage() {
  const model = useProjectDetailModel();
  const navigate = useNavigate();
  const { fromSearch, fromDashboard, fromTicket, fromTask, fromTaskBoard, fromStages } = useLocation().state ?? {};
  const backLabel = fromSearch ? "Назад · "+fromSearch : fromDashboard ? 'На главную' : fromTaskBoard ? 'Назад к задачам' : fromTask ? 'Назад к задаче' :
    fromTicket ? 'Назад к заявке' : fromStages ? (fromStages === 'detail' ? 'К этапу' : 'Все этапы') : '';
  const {
    loading,
    project,
    canEdit,
    statusMenuRef,
    setStatusMenuOpen,
    changingStatus,
    statusMenuOpen,
    handleChangeStatus,
    isActive,
    setShowEditProjectModal,
    setShowArchiveModal,
    members,
    projectTickets,
    contractsCount,
    setActiveTab,
    activeTab,
    stages,
    counterparty,
    loadMembers,
    showEditProjectModal,
    loadProject,
    showArchiveModal,
    archiving,
    handleArchive,
    showAddModal,
  } = model;

  /* ═══════════════════════════════════════════════════════════
     LOADING
  ═══════════════════════════════════════════════════════════ */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-9 w-9 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="rounded-2xl border border-[var(--border-color)] p-12 text-center">
        <FolderOpen className="mx-auto h-12 w-12 text-[var(--text-disabled)]" />

        <h2 className="mt-4 text-xl font-bold text-[var(--text-primary)]">Проект не найден</h2>

        <Link
          to="/projects"
          className="mt-5 inline-flex rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white"
        >
          Вернуться к проектам
        </Link>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════════ */

  return (
    <div className="pd-page">
      <div className="pd-content" data-tab={activeTab}>
        <div className="pd-main">
          <header className="pd-header">
            {backLabel ? (
              <button className="pd-back" onClick={() => navigate(-1)} aria-label={backLabel} title={backLabel}>
                <ArrowLeft size={22} />
              </button>
            ) : (
              <Link className="pd-back" to="/projects" aria-label="К проектам" title="К проектам">
                <ArrowLeft size={22} />
              </Link>
            )}
            <div className="pd-head">
              <div className="pd-title">
                <strong>Проект</strong>
                <code>#{project.key}</code>
                <div className="pd-status" ref={statusMenuRef} data-state={project.status}>
                  {canEdit && NEXT_STATUSES[project.status]?.length ? (
                    <>
                      <button
                        type="button"
                        disabled={changingStatus}
                        title="Сменить статус"
                        aria-expanded={statusMenuOpen}
                        onClick={() => setStatusMenuOpen((value) => !value)}
                      >
                        {PROJECT_STATUS_LABELS[project.status]}
                        {changingStatus ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <ChevronDown size={15} />
                        )}
                      </button>
                      {statusMenuOpen && (
                        <div className="pd-menu">
                          {NEXT_STATUSES[project.status].map((next) => (
                            <button
                              key={next}
                              type="button"
                              onClick={() => {
                                if (next === 'archived' && isActive) {
                                  setStatusMenuOpen(false);
                                  setShowArchiveModal(true);
                                } else {
                                  void handleChangeStatus(next as Project['status']);
                                }
                              }}
                            >
                              {PROJECT_STATUS_LABELS[next]}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <span>{PROJECT_STATUS_LABELS[project.status]}</span>
                  )}
                </div>
              </div>
              {canEdit && isActive && (
                <div className="pd-actions">
                  <ActionButton variant="edit"
                    type="button"
                    onClick={() => setShowEditProjectModal(true)}
                    title="Редактировать проект"
                    aria-label="Редактировать проект"
                  >
                    <Pencil size={16} /><span>Редактировать</span>
                  </ActionButton>
                  <button
                    type="button"
                    onClick={() => setShowArchiveModal(true)}
                    title="Архивировать проект"
                    aria-label="Архивировать проект"
                  >
                    <Archive size={17} />
                  </button>
                </div>
              )}
            </div>
            <h1>{project.name}</h1>
            <div className="pd-created"><CalendarDays size={18} />Создан {fmtDateTime(project.created_at)}</div>
            {counterparty && (
              <Link className="pd-mobile-company" to={`/counterparties/${counterparty.id}`}>
                <Building2 size={16} />
                {counterparty.name}
                <ArrowUpRight size={14} />
              </Link>
            )}
          </header>
          <nav className="pd-shortcuts" aria-label="Действия проекта">
            <Link state={{ fromProject: true }} to={`/projects/${project.id}/stages`}>
              <Milestone size={16} />
              Этапы{stages.length > 0 && <span>{stages.length}</span>}
              <ArrowUpRight size={14} />
            </Link>
            {stages.length > 0 && <Link state={{ fromProject: true }} to={`/projects/${project.id}/stages?view=timeline`}>
              Диаграмма Ганта <ArrowUpRight size={14}/>
            </Link>}
            {model.showTasks && <Link state={{ fromProject: true }} to={`/tasks?project_id=${project.id}`}>
              <Layers size={16} />
              Задачи
              {model.taskCounts && <span title="Активные задачи / всего задач">
                {model.taskCounts.active} из {model.taskCounts.total}
              </span>}
              <ArrowUpRight size={14} />
            </Link>}
            {canEdit && isActive && (
              <ActionLink className="pd-create" state={{ ticketOrigin: true }} to={`/tickets/new?project_id=${project.id}`}>
                <Plus size={17} />
                Создать заявку
              </ActionLink>
            )}
          </nav>
          <div className="pd-tabs">
            {[
              { id: 'info', label: 'Информация', icon: FolderOpen, count: 0 },
              { id: 'analytics', label: 'Аналитика', icon: BarChart3, count: 0 },
              { id: 'members', label: 'Участники', icon: Users, count: members.length },
              { id: 'tickets', label: 'Заявки', icon: Ticket, count: projectTickets.length },
              { id: 'contracts', label: 'Договоры', icon: FileText, count: contractsCount },
            ].map(({ id, label, icon: Icon, count }) => (
              <button
                type="button"
                key={id}
                aria-pressed={activeTab === id}
                onClick={() => setActiveTab(id as TabType)}
              >
                <Icon size={18} />
                {label}
                {count > 0 && <span>{count}</span>}
              </button>
            ))}
          </div>
          <ProjectTabs model={{ ...model, project }} />
        </div>
        <ProjectSidebar
          project={project}
          company={counterparty}
          owner={model.ownerDisplay}
          creator={model.creatorDisplay}
          contributors={members.filter(member => member.roles.includes('contributor'))
            .map(member => ({ id: member.user_id, ...model.resolveDisplay(member) }))}
        />
      </div>
      {/* MODALS */}
      {showEditProjectModal && (
        <ProjectEditModal
          project={project}
          onClose={() => setShowEditProjectModal(false)}
          onSaved={async () => {
            setShowEditProjectModal(false);
            await Promise.all([loadProject(true), loadMembers()]);
          }}
        />
      )}

      {showArchiveModal && (
        <ArchiveModal
          projectName={project.name}
          loading={archiving}
          onConfirm={handleArchive}
          onClose={() => setShowArchiveModal(false)}
        />
      )}

      {/* ADD MEMBERS */}
      {showAddModal && <AddMembersModal model={model} />}
    </div>
  );
}
