import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, X, CheckCircle2, RotateCcw, User, Mail } from 'lucide-react';
import { useTasksModel } from './model/useTasksModel';
import { TasksToolbar } from './ui/TasksToolbar';
import { TaskBoardFilters } from './ui/TaskBoardFilters';
import { TaskBoardContent } from './ui/TaskBoardContent';
import { ST_LABEL } from './model/config';
import { DragPanel } from './ui/DragPanel';
import { Navigate, useSearchParams } from 'react-router-dom';
import { AssignModal } from './ui/AssignModal';
import { CompleteModal } from './ui/CompleteModal';
import { ReviewModal } from './ui/ReviewModal';
import { ConfirmModal } from './ui/ConfirmModal';
export { TCard } from './ui/TaskCard';

/* ───────────────── main page ───────────────── */
export default function TasksPage() {
  const [params] = useSearchParams();
  if (params.get('create') === '1') {
    const search = new URLSearchParams(params);
    search.delete('create');
    return <Navigate replace to={{ pathname: '/tasks/new', search: search.toString() }} />;
  }
  return <TasksBoard />;
}

function TasksBoard() {
  const model = useTasksModel();
  const {
    onDE, loading, umap, setProfileUser,
    viewMode, cols, drag, onDrop, boardScrollWidth,
    boardViewportWidth, fixedBoardScrollbarStyle, bottomTrackRef,
    handleScrollbarTrackClick, handleScrollbarPointerDown, handleScrollbarPointerMove,
    handleScrollbarPointerUp, scrollbarThumbPercentRef, lastMove, pauseUndoTimer,
    resumeUndoTimer, undoLastMove, undoingMove, setLastMove, dragInfo,
    setAssignIntent, setCompleteIntent,
    assignIntent, assignLd, handleAssignAndMove, completeIntent, completeLd,
    handleComplete, reviewIntent, reviewLd, setReviewIntent, handleReviewAndMove,
    confirmIntent, confirmLd, setConfirmIntent, handleConfirmMove, profileUser
  } = model;

  return (
    <div className="desk-section desk-board flex flex-col h-full" onDragEnd={onDE}>
      <TasksToolbar model={model} />

      <TaskBoardFilters model={model} />

      <TaskBoardContent model={model} />

      {viewMode === 'kanban' &&
        !loading &&
        cols.length > 0 &&
        boardScrollWidth > boardViewportWidth + 2 &&
        createPortal(
          <div style={fixedBoardScrollbarStyle} className="px-1">
            <div
              ref={bottomTrackRef}
              onClick={handleScrollbarTrackClick}
              className="relative h-3 rounded-full bg-[var(--hover-2)] border border-[var(--border-color)] cursor-pointer select-none"
            >
              <div
                data-scroll-thumb="true"
                onPointerDown={handleScrollbarPointerDown}
                onPointerMove={handleScrollbarPointerMove}
                onPointerUp={handleScrollbarPointerUp}
                onPointerCancel={handleScrollbarPointerUp}
                className="absolute top-[1px] bottom-[1px] left-0 rounded-full bg-[var(--text-primary)]/20 cursor-grab active:cursor-grabbing touch-none will-change-transform"
                style={{
                  width: `${scrollbarThumbPercentRef.current}%`,
                  transform: 'translateX(0px)',
                }}
              />
            </div>
          </div>,
          document.body,
        )}

      <AnimatePresence>
        {lastMove && !drag && (
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] w-[min(520px,calc(100vw-24px))]"
          >
            <div
              onMouseEnter={pauseUndoTimer}
              onMouseLeave={resumeUndoTimer}
              className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-[var(--bg-card)] border border-emerald-500/50 shadow-lg"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-[var(--text-primary)]">Задача перенесена</div>
                <div className="mt-0.5 text-xs text-[var(--text-primary)]/50 truncate">
                  #{lastMove.number} · {ST_LABEL[lastMove.to]}
                </div>
              </div>

              <button
                type="button"
                onClick={undoLastMove}
                disabled={undoingMove}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 transition-colors disabled:opacity-50 shrink-0"
              >
                {undoingMove ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                {undoingMove ? 'Возвращаем...' : 'Вернуть'}
              </button>

              <button
                type="button"
                onClick={() => setLastMove(null)}
                title="Скрыть"
                className="p-1.5 rounded-lg text-[var(--text-primary)]/30 hover:text-[var(--text-primary)] hover:bg-[var(--hover-2)] transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{dragInfo && <DragPanel task={dragInfo} onDrop={onDrop} />}</AnimatePresence>

      {assignIntent && (
        <AssignModal
          task={assignIntent.task}
          targetStatus={assignIntent.targetStatus}
          umap={umap}
          loading={assignLd}
          onClose={() => {
            if (!assignLd) setAssignIntent(null);
          }}
          onOk={handleAssignAndMove}
        />
      )}

      {completeIntent && (
        <CompleteModal
          task={completeIntent.task}
          loading={completeLd}
          onClose={() => {
            if (!completeLd) setCompleteIntent(null);
          }}
          onOk={handleComplete}
        />
      )}

      {reviewIntent && (
        <ReviewModal
          task={reviewIntent.task}
          umap={umap}
          loading={reviewLd}
          onClose={() => { if (!reviewLd) setReviewIntent(null); }}
          onOk={handleReviewAndMove}
        />
      )}

      {confirmIntent && (
        <ConfirmModal
          task={confirmIntent.task}
          from={confirmIntent.from}
          to={confirmIntent.to}
          loading={confirmLd}
          onClose={() => { if (!confirmLd) setConfirmIntent(null); }}
          onOk={handleConfirmMove}
        />
      )}

      {profileUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setProfileUser(null)}
          />

          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-5 py-4">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Профиль исполнителя
              </h2>
              <button
                type="button"
                onClick={() => setProfileUser(null)}
                className="rounded-lg p-2 text-[var(--text-primary)]/40 hover:bg-[var(--hover-2)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-center gap-4">
                {profileUser.avatar_url ? (
                  <img
                    src={profileUser.avatar_url}
                    alt=""
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
                    <User className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-[var(--text-primary)]">
                    {profileUser.full_name || profileUser.username || '—'}
                  </p>
                  {profileUser.email && (
                    <p className="truncate text-sm text-[var(--text-primary)]/50">
                      {profileUser.email}
                    </p>
                  )}
                </div>
              </div>

              {'roles' in profileUser && profileUser.roles && profileUser.roles.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs uppercase tracking-wider text-[var(--text-primary)]/40">
                    Роли
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {profileUser.roles.map((r) => (
                      <span
                        key={r}
                        className="rounded-lg border border-[var(--border-color)] bg-[var(--hover-1)] px-2 py-0.5 text-xs text-[var(--text-primary)]/70"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {profileUser.email && (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)]/40 px-3 py-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[var(--text-primary)]/40" />
                  <a
                    href={`mailto:${profileUser.email}`}
                    className="truncate text-sm text-[var(--accent)] hover:underline"
                  >
                    {profileUser.email}
                  </a>
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-[var(--border-color)] px-5 py-3">
              <button
                type="button"
                onClick={() => setProfileUser(null)}
                className="rounded-xl bg-[var(--hover-2)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]/70 hover:bg-[var(--hover-3)]"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
