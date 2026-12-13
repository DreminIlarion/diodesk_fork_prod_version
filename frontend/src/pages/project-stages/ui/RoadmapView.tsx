import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Map as MapIcon, Layers } from 'lucide-react';
import type { ProjectStageResponse } from '@/entities/types';
import { type UsersMap, type NodePos } from '../model/types';
import { buildGraphColumns, effectiveStatus, isOverPlan, overrunDays, formatShort,
  stageWorkdays, getInitials } from '../lib/helpers';
import { COL_W, ROW_GAP, TOP_PAD, NODE_R, NODE_D, BOTTOM_PAD, STATUS, CARD_W } from '../model/config';
import { SectionCard } from './SectionCard';
import { EmptyState } from './EmptyState';

export function RoadmapView({
  stages,
  users,
  onOpen,
}: {
  stages: ProjectStageResponse[];
  users: UsersMap;
  onOpen: (stage: ProjectStageResponse) => void;
}) {
  const columns = useMemo(() => buildGraphColumns(stages), [stages]);

  const { nodes, edges, svgW, svgH } = useMemo(() => {
    const columnCount = columns.length;
    const maxRows = Math.max(...columns.map(c => c.length), 1);
    const graphWidth = columnCount * COL_W;
    const leftPadding = COL_W / 2;

    const nodePositions: NodePos[] = [];

    columns.forEach((column, columnIndex) => {
      const centerX = leftPadding + columnIndex * COL_W;
      const columnHeight = (column.length - 1) * ROW_GAP;
      const totalHeight = (maxRows - 1) * ROW_GAP;
      const startY = TOP_PAD + NODE_R + (totalHeight - columnHeight) / 2;

      column.forEach((stage, rowIndex) => {
        nodePositions.push({
          id: stage.id,
          cx: centerX,
          cy: startY + rowIndex * ROW_GAP,
          col: columnIndex,
          row: rowIndex,
          stage,
        });
      });
    });

    const graphEdges: { from: NodePos; to: NodePos; done: boolean }[] = [];

    for (let ci = 0; ci < columnCount - 1; ci++) {
      const fromNodes = nodePositions.filter(n => n.col === ci);
      const toNodes = nodePositions.filter(n => n.col === ci + 1);

      for (const from of fromNodes) {
        for (const to of toNodes) {
          graphEdges.push({
            from,
            to,
            done: from.stage.status === 'completed',
          });
        }
      }
    }

    const width = graphWidth + 20;
    const height =
      TOP_PAD + (maxRows - 1) * ROW_GAP + NODE_D + BOTTOM_PAD;

    return {
      nodes: nodePositions,
      edges: graphEdges,
      svgW: Math.max(width, 600),
      svgH: Math.max(height, 400),
    };
  }, [columns]);

  if (!stages.length) {
    return (
      <SectionCard
        title="Карта проекта"
        description="Визуальная последовательность этапов"
        icon={MapIcon}
      >
        <EmptyState
          icon={MapIcon}
          title="Карта пока пустая"
          description="Создайте этапы проекта, чтобы увидеть их последовательность."
        />
      </SectionCard>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border-color)] bg-[var(--hover-1)] px-6 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--hover-2)]">
          <MapIcon className="h-5 w-5 text-[var(--text-secondary)]" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Карта проекта
          </h3>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Последовательность выполнения этапов
          </p>
        </div>

        {columns.some(c => c.length > 1) && (
          <span className="inline-flex items-center gap-2 rounded-lg bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400">
            <Layers className="h-4 w-4" />
            Параллельные этапы
          </span>
        )}
      </div>

      <div className="overflow-auto p-6" style={{ maxHeight: 780 }}>
        <div
          className="relative mx-auto"
          style={{ width: svgW, height: svgH, minWidth: svgW }}
        >
          <svg
            className="pointer-events-none absolute inset-0"
            width={svgW}
            height={svgH}
          >
            <defs>
              <marker
                id="stage-arrow-completed"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L8,3 L0,6" fill="#10b981" />
              </marker>
              <marker
                id="stage-arrow-pending"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L8,3 L0,6" fill="#64748b" />
              </marker>
            </defs>

            {edges.map((edge, index) => {
              const x1 = edge.from.cx + NODE_R + 4;
              const y1 = edge.from.cy;
              const x2 = edge.to.cx - NODE_R - 12;
              const y2 = edge.to.cy;

              const straight = Math.abs(y1 - y2) < 5;
              const middleX = (x1 + x2) / 2;

              const d = straight
                ? `M${x1},${y1} L${x2},${y2}`
                : `M${x1},${y1} C${middleX},${y1} ${middleX},${y2} ${x2},${y2}`;

              return (
                <motion.path
                  key={index}
                  d={d}
                  fill="none"
                  stroke={edge.done ? '#10b981' : '#64748b'}
                  strokeWidth={edge.done ? 2.5 : 1.5}
                  strokeDasharray={edge.done ? undefined : '6 4'}
                  markerEnd={
                    edge.done
                      ? 'url(#stage-arrow-completed)'
                      : 'url(#stage-arrow-pending)'
                  }
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{
                    pathLength: 1,
                    opacity: edge.done ? 0.7 : 0.35,
                  }}
                  transition={{ delay: 0.15 + index * 0.03, duration: 0.45 }}
                />
              );
            })}
          </svg>

          {nodes.map((node, nodeIndex) => {
            const stage = node.stage;
            const effective = effectiveStatus(stage);
            const config = STATUS[effective];
            const Icon = config.icon;

            const active = stage.status === 'active';
            const responsible = stage.responsible_id
              ? users[stage.responsible_id]
              : null;
            const overdue = isOverPlan(stage);
            const overdueDays = overrunDays(stage);
            const assigneeIds = stage.assignee_ids ?? [];

            return (
              <motion.div
                key={stage.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  delay: 0.08 + nodeIndex * 0.05,
                  type: 'spring',
                  stiffness: 300,
                  damping: 25,
                }}
                className="absolute"
                style={{
                  left: node.cx - NODE_R,
                  top: node.cy - NODE_R,
                  zIndex: 10,
                }}
              >
                {active && (
                  <span
                    className="absolute animate-ping rounded-full bg-blue-500/15"
                    style={{ width: NODE_D, height: NODE_D }}
                  />
                )}

                <button
                  type="button"
                  onClick={() => onOpen(stage)}
                  className={`relative z-10 flex items-center justify-center rounded-full text-sm font-bold text-white transition-transform hover:scale-110 ${config.bar} ${active ? `ring-4 ${config.ring}` : ''
                    }`}
                  style={{
                    width: NODE_D,
                    height: NODE_D,
                    boxShadow: 'var(--shadow-md)',
                  }}
                >
                  {String(stage.execution_order).padStart(2, '0')}

                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)]">
                    <Icon className={`h-3.5 w-3.5 ${config.text}`} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpen(stage)}
                  className={`absolute rounded-xl border bg-[var(--bg-card)] p-3.5 text-left transition-colors hover:bg-[var(--hover-2)] ${overdue
                    ? 'border-[var(--accent)]/30'
                    : 'border-[var(--border-color)]'
                    }`}
                  style={{
                    top: NODE_D + 12,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: CARD_W,
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <h4 className="mb-2 line-clamp-2 text-sm font-bold leading-5 text-[var(--text-primary)]">
                    {stage.name}
                  </h4>

                  <p className={`text-xs font-semibold ${config.text}`}>
                    {config.label}
                  </p>

                  <div className="mt-3 flex items-start gap-2 text-xs text-[var(--text-muted)]">
                    <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <div>
                      <p>
  {formatShort(stage.planned_start)}
  {' — '}
  {formatShort(stage.planned_end)}
</p>
{(() => {
  const wd = stageWorkdays(stage);
  return wd != null ? (
    <p className="mt-1 text-xs">
      {wd} дн. / {wd * 8} ч
    </p>
  ) : null;
})()}
                      {overdue && (
                        <p className="mt-1 font-semibold text-[var(--accent)]">
                          Отклонение +{overdueDays} дн.
                        </p>
                      )}
                    </div>
                  </div>

                  {responsible && (
                    <div className="mt-3 flex items-center gap-2 border-t border-[var(--border-color)] pt-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-[9px] font-bold text-white">
                        {getInitials(responsible.full_name)}
                      </div>
                      <span className="truncate text-xs text-[var(--text-secondary)]">
                        {responsible.full_name}
                      </span>
                    </div>
                  )}


                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
