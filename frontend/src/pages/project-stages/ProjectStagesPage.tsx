import { StatusBadge } from './ui/StatusBadge';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { ProjectReport } from '@/widgets/project-report/ProjectReport';
import { useLayoutEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Plus, FolderOpen } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useProjectStagesModel } from './model/useProjectStagesModel';
import { LoadingState } from './ui/LoadingState';
import { EmptyState } from './ui/EmptyState';
import { ViewNavigation } from './ui/ViewNavigation';
import { StageWorkspace } from './ui/StageWorkspace';
import { OverviewView } from './ui/OverviewView';
import { RoadmapView } from './ui/RoadmapView';
import { TimelineView } from './ui/TimelineView';
import { BoardView } from './ui/BoardView';
import { AnalyticsView } from './ui/AnalyticsView';
import { StageFormView } from './ui/StageFormView';
import { StageDetail } from './ui/StageDetail';
import { DeleteStageModal } from './ui/DeleteStageModal';
import './stages.css';

/* ═══════════════════════════════════════════════════════════════
   PROJECT STAGES PAGE
   ═══════════════════════════════════════════════════════════════ */
export default function ProjectStagesPage() {
  const { state } = useLocation();
  const originLabel = state?.fromSearch && !state?.stagesOrigin ? "Назад · "+state.fromSearch : state?.fromTaskBoard ? 'К задачам' : state?.fromTicket ? 'К заявке' : state?.fromTask ? 'К задаче' : state?.fromProject && !state?.stagesOrigin ? 'К проекту' : null;
  const {
    recordId, recordTab, openRecords, loading, projectId, project, navigate, screen, view, goCreate, setView, stages,
    users, goDetail, moveStage, selectedStage, editing, busy, updateStage, setEditing,
    user, goList, setDeletingStage, changeStatus, setAssignees, createStage,
    deletingStage, deleteStage, assignResponsible, pendingDetails, setPendingDetails
  } = useProjectStagesModel();

  const draft = pendingDetails?.id === selectedStage?.id ? pendingDetails : null;
  const readOnly = !canViewTasks(user);
  const showEditor = !readOnly && (editing || !!draft);
  useLayoutEffect(() => {
    if (screen.type !== 'list') window.scrollTo({top:0, behavior:'instant'});
  }, [screen.type, selectedStage?.id, showEditor]);

  function editStage(stage:NonNullable<typeof selectedStage>) {
    goDetail(stage);
    setEditing(true,stage.id);
  }

  function closeEditor() {
    setPendingDetails(null);
    setEditing(false);
  }

  /* LOADING */
  if (loading) return <LoadingState />;

  if (!projectId || !project) {
    return (
      <div className="max-w-[1600px] mx-auto">
        <EmptyState
          icon={FolderOpen}
          title="Проект не найден"
          description="Не удалось получить данные проекта."
          action={
            <ActionButton onClick={() => navigate('/projects')}>
              <ArrowLeft className="w-4 h-4" /> К проектам
            </ActionButton>
          }
        />
      </div>
    );
  }

  return (
    <div className="stages-page">
      {screen.type === 'list' ? (
        <header className="st-head">
          <div className="st-title">
            {state?.fromProject
              ? <button aria-label="Вернуться к проекту" onClick={() => navigate(-1)}><ArrowLeft size={22}/></button>
              : <Link to={'/projects/' + projectId} state={{fromStages: screen.type}} aria-label="Вернуться к проекту"><ArrowLeft size={22}/></Link>}
            <div>
              <h1>Этапы проекта <span>{stages.length}</span></h1>
              <Link to={`/projects/${projectId}`} state={{fromStages: screen.type, stageView: view}}><b>#{project.key}</b> {project.name} <ArrowUpRight size={16}/></Link>
            </div>
          </div>
          {!readOnly && <ActionButton onClick={goCreate}><Plus size={18}/>Создать этап</ActionButton>}
        </header>
      ) : (
        <nav className="st-path">
          <button disabled={busy} onClick={() => showEditor ? closeEditor() : originLabel ? navigate(-1) : goList()}>
            <ArrowLeft size={18}/>{showEditor ? 'К этапу' : originLabel ?? 'Все этапы'}
          </button>
          <span>/</span>
          <Link to={`/projects/${projectId}`} state={{fromStages: screen.type, stageView: view}}>{project.name}</Link>
          {originLabel && selectedStage && <button onClick={goList}>Все этапы</button>}
        </nav>
      )}
      {screen.type === 'detail' && !selectedStage && (
        <EmptyState title="Этап не найден" description="Проверьте ссылку или выберите другой этап." icon={FolderOpen}
          action={<ActionButton onClick={goList}>Все этапы</ActionButton>}/>
      )}
      {/* CONTENT */}

        {readOnly && screen.type !== 'detail' && <section className="st-panel st-body">
        {!stages.length && <p>Этапы пока не запланированы.</p>}
        {stages.map(stage=><button type="button" className="st-record w-full text-left" key={stage.id} onClick={()=>goDetail(stage)}>
          <div><strong>{stage.execution_order}. {stage.name}</strong>
          <small>{stage.planned_end ? 'До '+new Date(stage.planned_end).toLocaleDateString('ru-RU') : 'Срок пока не указан'}</small></div>
          <StatusBadge status={stage.status}/><ArrowUpRight size={17}/>
        </button>)}
      </section>}
      {!readOnly && screen.type === 'list' && (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="st-stack">

            <ViewNavigation view={view} onChange={setView} />

            {(view === 'plan' || view === 'records') && (
              <StageWorkspace projectId={projectId} stages={stages} users={users} view={view}
                recordId={recordId} recordTab={recordTab} openRecords={openRecords}
                onEdit={editStage} onOpen={goDetail} onCreate={goCreate}/>
            )}

            {view === 'overview' && (
              <OverviewView stages={stages} users={users} onOpen={goDetail} onCreate={goCreate} />
            )}

            {view === 'roadmap' && (
              <RoadmapView stages={stages} users={users} onOpen={goDetail} />
            )}

            {view === 'timeline' && (
              <TimelineView stages={stages} users={users} projectId={projectId} onOpen={goDetail} />
            )}

            {view === 'board' && (
              <BoardView stages={stages} users={users} onOpen={goDetail} onMove={moveStage} />
            )}

            {view === 'analytics' && (
              <>
                <ProjectReport projectId={projectId} stages={stages}/>
                <AnalyticsView stages={stages} users={users} onOpen={goDetail} />
              </>
            )}
          </motion.div>
        )}

        {screen.type === 'detail' && selectedStage && (
          <motion.div key={`detail-${selectedStage.id}`} initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}>
            {showEditor ? (
              <StageFormView stages={stages}
                stage={draft ?? selectedStage}
                partialSave={!!draft}
                nextOrder={selectedStage.execution_order}
                users={users}
                saving={busy}
                onSave={updateStage}
                onCancel={closeEditor}
              />
            ) : (
              <StageDetail readOnly={readOnly} key={selectedStage.id}
                stage={selectedStage}
                users={users}
                currentUserId={user?.id}
                onAssign={assignResponsible}

                busy={busy}
                projectId={projectId}
                stages={stages} onOpen={goDetail}
                onEdit={() => setEditing(true)}
                onDelete={() => setDeletingStage(selectedStage)}
                onAction={action => changeStatus(selectedStage.id, action)}
                onSetAssignees={ids => setAssignees(selectedStage.id, ids)}
              />
            )}
          </motion.div>
        )}

        {!readOnly && screen.type === 'create' && (
          <StageFormView stages={stages}
            key="create"
            nextOrder={Math.max(0,...stages.map(s => s.execution_order)) + 1}
            users={users}
            saving={busy}
            onSave={createStage}
            onCancel={goList}
          />
        )}


      {/* DELETE CONFIRMATION */}
      {deletingStage && (
        <DeleteStageModal
          stage={deletingStage}
          loading={busy}
          onConfirm={deleteStage}
          onClose={() => setDeletingStage(null)}
        />
      )}

    </div>
  );
}
