import { Loader2, FileText, BarChart3 } from 'lucide-react';
import TaskAnalytics from '@/widgets/task-analytics/TaskAnalytics';
import type { useTasksModel } from '../model/useTasksModel';
import { ListView } from './ListView';
import { moveRoute } from '../model/moveRoute';
import { KCol } from './KanbanColumn';
import { TaskConnections } from './TaskConnections';

export function TaskBoardContent({ model }: { model: ReturnType<typeof useTasksModel> }) {
  const {
    viewMode, mode, selP, selA, selT, loading, disp, umap, cols,
    boardScrollRef, handleBoardScroll, boardInnerRef, dragO, drag, highlightTaskId,
    moreCol, onDS, onDE, onDO, onDL, onDrop, createTask, more, openTask, surface
  } = model;

  return (
    <div ref={surface} className="flex flex-col">
      {viewMode === 'analytics' ? (
        (mode === 'project' && !selP) || (mode === 'assignee' && !selA) || (mode === 'ticket' && !selT) ? (
          <div className="flex flex-col items-center justify-center h-full text-[var(--text-primary)]/30">
            <BarChart3 className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-base font-medium">
              {mode === 'project' && !selP
                ? 'Выберите проект'
                : mode === 'assignee' && !selA
                  ? 'Выберите исполнителя'
                  : 'Выберите заявку'}
            </p>
            <p className="text-sm mt-1 text-[var(--text-primary)]/25">
              После выбора здесь появится аналитика
            </p>
          </div>
        ) : (
          <TaskAnalytics
            users={umap}
            tasks={disp.flatMap(column=>column.tasks.items)}
            loading={model.analyticsLoading}
            refreshing={model.refreshing}
            error={model.boardError}
            load={model.fetchBoard}
            onTaskOpen={openTask}
          />
        )
      ) : loading ? (
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
        </div>
      ) : viewMode === 'list' ? (
        <ListView columns={disp} more={more} moreCol={moreCol} umap={umap} onView={openTask} />
      ) : !cols.length ? (
        <div className="flex flex-col items-center justify-center h-full text-[var(--text-primary)]/30">
          <FileText className="w-12 h-12 mb-3 opacity-50" />
          <p className="text-base font-medium">
            {mode === 'project' && !selP
              ? 'Выберите проект'
              : mode === 'assignee' && !selA
                ? 'Выберите исполнителя'
                : mode === 'ticket' && !selT
                  ? 'Выберите заявку'
                  : 'Нет задач'}
          </p>
        </div>
      ) : (
        <div className="relative flex flex-col">
          {!drag && <TaskConnections board={boardScrollRef} />}
          <div
            ref={boardScrollRef}
            onScroll={handleBoardScroll}
            className="overflow-x-auto overflow-y-hidden pb-6 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div ref={boardInnerRef} className="flex gap-3 w-max min-w-full">
              {disp.map((c) => (
                <KCol
                  key={c.status}
                  col={c}
                  umap={umap}
                  visible={model.visibleStatuses}
                  allowed={drag ? !!moveRoute(drag.from, c.status, model.visibleStatuses) : undefined}
                  onMove={model.moveTo}
                  isDO={dragO === c.status}
                  dragId={drag?.id ?? null}
                  highlightTaskId={highlightTaskId}
                  ldMore={moreCol === c.status}
                  onDS={onDS}
                  onDE={onDE}
                  onDO={onDO}
                  onDL={onDL}
                  onDrop={onDrop}
                  onAdd={createTask}
                  onView={openTask}
                  onMore={more}
                  onCreateSubtask={parent => createTask('backlog', parent.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

