import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronRight, Plus, FolderOpen } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useProjectStagesModel } from './model/useProjectStagesModel';
import { LoadingState } from './ui/LoadingState';
import { EmptyState } from './ui/EmptyState';
import { ViewNavigation } from './ui/ViewNavigation';
import { TableView } from './ui/TableView';
import { OverviewView } from './ui/OverviewView';
import { RoadmapView } from './ui/RoadmapView';
import { TimelineView } from './ui/TimelineView';
import { BoardView } from './ui/BoardView';
import { AnalyticsView } from './ui/AnalyticsView';
import { StageFormView } from './ui/StageFormView';
import { StageDetail } from './ui/StageDetail';
import { DeleteStageModal } from './ui/DeleteStageModal';
import { Toasts } from './ui/Toasts';

/* ═══════════════════════════════════════════════════════════════
   PROJECT STAGES PAGE
   ═══════════════════════════════════════════════════════════════ */
export default function ProjectStagesPage() {
  const {
    loading, projectId, project, navigate, screen, view, goCreate, setView, stages,
    users, goDetail, moveStage, selectedStage, editing, busy, updateStage, setEditing,
    user, goList, setDeletingStage, changeStatus, setAssignees, createStage,
    deletingStage, deleteStage, toasts, setToasts
  } = useProjectStagesModel();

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
            <ActionButton onClick={() => navigate('/projects')} className="px-5 py-3 text-sm">
              <ArrowLeft className="w-4 h-4" /> К проектам
            </ActionButton>
          }
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1900px] mx-auto space-y-6 pb-12 animate-in fade-in duration-500">

      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(`/projects/${projectId}`)}
            title="Вернуться к проекту"
            className="w-11 h-11 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--hover-2)]">
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
              <Link to="/projects" className="hover:text-[var(--accent)]">Проекты</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link to={`/projects/${projectId}`} className="hover:text-[var(--accent)]">{project.name}</Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-[var(--text-secondary)]">Этапы</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Этапы проекта
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {project.name} <span className="mx-1">·</span> {project.key}
            </p>
          </div>
        </div>

        {screen.type === 'list' && view !== 'table' && (
          <ActionButton onClick={goCreate} className="px-5 py-3 text-sm font-semibold">
            <Plus className="w-4 h-4" /> Создать этап
          </ActionButton>
        )}
      </div>

      {/* CONTENT */}
      <AnimatePresence mode="wait">
        {screen.type === 'list' && (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }} className="space-y-5">

            <ViewNavigation view={view} onChange={setView} />

            {view === 'table' && (
              <TableView stages={stages} users={users} onOpen={goDetail} onCreate={goCreate} />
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
              <AnalyticsView stages={stages} users={users} onOpen={goDetail} />
            )}
          </motion.div>
        )}

        {screen.type === 'detail' && selectedStage && (
          <motion.div key={`detail-${selectedStage.id}`} initial={{ opacity: 0 }}
            animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {editing ? (
              <StageFormView
                stage={selectedStage}
                nextOrder={selectedStage.execution_order}
                users={users}
                saving={busy}
                onSave={updateStage}
                onCancel={() => setEditing(false)}
              />
            ) : (
              <StageDetail
                stage={selectedStage}
                users={users}
                currentUserId={user?.id}
                totalStages={stages.length}
                busy={busy}
                projectId={projectId}
                onBack={goList}
                onEdit={() => setEditing(true)}
                onDelete={() => setDeletingStage(selectedStage)}
                onAction={action => changeStatus(selectedStage.id, action)}
                onSetAssignees={ids => setAssignees(selectedStage.id, ids)}
              />
            )}
          </motion.div>
        )}

        {screen.type === 'create' && (
          <StageFormView
            key="create"
            nextOrder={stages.length + 1}
            users={users}
            saving={busy}
            onSave={createStage}
            onCancel={goList}
          />
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION */}
      {deletingStage && (
        <DeleteStageModal
          stage={deletingStage}
          loading={busy}
          onConfirm={deleteStage}
          onClose={() => setDeletingStage(null)}
        />
      )}

      <Toasts
        items={toasts}
        onClose={id => setToasts(prev => prev.filter(t => t.id !== id))}
      />
    </div>
  );
}
