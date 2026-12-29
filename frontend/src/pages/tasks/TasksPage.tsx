import { ContactLink } from '@/shared/ui/CopyValue';
import { useState, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Loader2, X, CheckCircle2, RotateCcw, User, Mail } from 'lucide-react';
import { useTasksModel } from './model/useTasksModel';
import { TasksToolbar } from './ui/TasksToolbar';
import { TaskBoardFilters } from './ui/TaskBoardFilters';
import { TaskBoardContent } from './ui/TaskBoardContent';
import { returnRoute } from './model/moveRoute';
import { ST_LABEL } from './model/config';
import { DragPanel } from './ui/DragPanel';
import { Navigate, useSearchParams } from 'react-router-dom';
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
  const page = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>('.app-content-shift > header');
    if (!header) return;
    const update = () => page.current?.style.setProperty('--tasks-top', header.offsetHeight + 'px');
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  const {
    onDE, loading, setProfileUser,
    viewMode, cols, drag, onDrop, boardScrollWidth,
    boardViewportWidth, fixedBoardScrollbarStyle, bottomTrackRef,
    handleScrollbarTrackClick, handleScrollbarPointerDown, handleScrollbarPointerMove,
    handleScrollbarPointerUp, scrollbarThumbPercentRef, lastMove, pauseUndoTimer,
    resumeUndoTimer, undoLastMove, undoingMove, setLastMove, dragInfo,
    intent, profileUser, visibleStatuses, setVisibleStatuses,
  } = model;

  return (
    <div ref={page} data-view={viewMode} className="desk-section desk-board flex flex-col" onDragEnd={onDE}>
      <ScrollTop page={page} viewMode={viewMode}/>
      <TasksToolbar model={model} />

      <TaskBoardFilters model={model} />

      <div className="kc-surface relative flex min-h-0 flex-1 flex-col">
        {dragInfo && <div className="kc-drag-anchor"><DragPanel visible={visibleStatuses} task={dragInfo} onDrop={onDrop} /></div>}
        <TaskBoardContent model={model} />
      </div>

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
        {lastMove && !intent && !drag && (
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] w-[min(520px,calc(100vw-24px))]"
          >
            <div
              role="status" onFocus={pauseUndoTimer} onBlur={resumeUndoTimer}
              onMouseEnter={pauseUndoTimer}
              onMouseLeave={resumeUndoTimer}
              className="desk-notice flex-wrap" data-tone="success"
            >
              <div className="notice-mark">
                <CheckCircle2 size={20} />
              </div>

              <div className="flex-1 min-w-[165px]">
                <div className="notice-title truncate" title={lastMove.title}>{lastMove.title}</div>
                <div className="notice-text">
                  {ST_LABEL[lastMove.from]} → {ST_LABEL[lastMove.to]}
                </div>
              </div>

              {!visibleStatuses.includes(lastMove.to) && (
                <button className="text-sm underline" onClick={() => {
                  setVisibleStatuses([...visibleStatuses, lastMove.to]);
                  model.revealTask(lastMove.taskId);
                }}>Показать колонку</button>
              )}
              {returnRoute(lastMove.to, lastMove.from) ? (
              <button
                type="button"
                title={'Вернуть статус «' + ST_LABEL[lastMove.from] + '»'}
                onClick={undoLastMove}
                disabled={undoingMove}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--hover-2)] text-[var(--text-primary)] text-sm font-semibold hover:bg-[var(--hover-3)] transition-colors disabled:opacity-50 shrink-0"
              >
                {undoingMove ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                {undoingMove ? 'Возвращаем...' : 'Вернуть статус'}
              </button>
              ) : <span className="text-sm text-[var(--text-secondary)]">Возврат недоступен</span>}

              <button
                type="button"
                onClick={() => setLastMove(null)}
                title="Скрыть"
                className="notice-close" aria-label="Закрыть уведомление"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>



      {intent && <ConfirmModal intent={intent} model={model} />}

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
                  <ContactLink
                    href={`mailto:${profileUser.email}`}
                    className="truncate text-sm text-[var(--accent)] hover:underline"
                  >
                    {profileUser.email}
                  </ContactLink>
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


function ScrollTop({page,viewMode}:{page:React.RefObject<HTMLDivElement|null>;viewMode:string}) {
  const [scrolled, setScrolled] = useState(false);
  useLayoutEffect(() => {
    const update = () => setScrolled(window.scrollY > 320 ||
      Array.from(page.current?.querySelectorAll('[data-scroll-area]') ?? []).some(el => el.scrollTop > 320) ||
      (page.current?.getBoundingClientRect().top ?? 0) < -320);
    document.addEventListener('scroll', update, true);
    update();
    return () => document.removeEventListener('scroll', update, true);
  }, [page,viewMode]);
  return scrolled ? <button aria-label="Наверх" title="Наверх" className="fixed bottom-12 right-6 z-40 grid size-11 place-items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] shadow-lg hover:text-[var(--accent)]"
        onClick={() => {
          page.current?.querySelectorAll('[data-scroll-area]').forEach(el => el.scrollTo({top:0, behavior:'smooth'}));
          page.current?.scrollIntoView({block:'start', behavior:'smooth'});
        }}><ArrowUp size={21}/></button> : null;
}
