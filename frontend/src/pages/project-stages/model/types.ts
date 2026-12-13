import type { ProjectStageResponse, StageResponsible } from '@/entities/types';

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */
export type StageStatus = 'planned' | 'active' | 'completed' | 'on_hold' | 'skipped';

export type EffectiveStatus = StageStatus | 'overdue';

export type ViewType = 'table' | 'overview' | 'roadmap' | 'timeline' | 'board' | 'analytics';

export type TimelineScale = 'days' | 'weeks' | 'months';

export type SortKey = 'order' | 'name' | 'status' | 'responsible' | 'dates' | 'duration';

export type SortDir = 'asc' | 'desc';

export type Screen = { type: 'list' } | { type: 'detail'; stageId: string } | { type: 'create' };

export interface StagePayload {
  name: string;
  order: number;
  status: StageStatus;
  planned_start: string | null;
  planned_end: string | null;
  responsible_id: string | null;
  description: string | null;
  completion_criteria: string[];
  planned_duration_days: number | null;
}

export interface StageForm {
  name: string;
  order: string;
  status: StageStatus;
  responsible_id: string;
  planned_start: string;
  planned_end: string;
  planned_duration_days: string;
  description: string;
  completion_criteria: string[];
}

export interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export type UsersMap = Record<string, StageResponsible>;

/* ═══════════════════════════════════════════════════════════════
   ROADMAP — PARALLEL GROUPING
   ═══════════════════════════════════════════════════════════════ */

/**
 * Группировка по пересечению плановых сроков.
 *
 * Этапы с пересекающимися датами располагаются в одной колонке.
 * Статус не влияет на группировку.
 *
 * Этапы без дат располагаются последовательно.
 *
 * ВАЖНО: используем пересечение с ОБЩИМ интервалом группы,
 * а не только с первым этапом. Это предотвращает ложное
 * объединение цепочек пересечений.
 */
export type RoadmapGroup = ProjectStageResponse[];

/* ═══════════════════════════════════════════════════════════════
   ROADMAP VIEW (старая — колонки по порядку)
   ═══════════════════════════════════════════════════════════════ */
export type GraphCol = ProjectStageResponse[];

export interface NodePos {
  id: string;
  cx: number;
  cy: number;
  col: number;
  row: number;
  stage: ProjectStageResponse;
}
