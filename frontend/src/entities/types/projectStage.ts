export interface StageResponsible {
  id: string;
  full_name: string;
  email: string;
}

export interface ProjectStageResponse {
  id: string;
  project_id: string;
  created_at: string;
  updated_at: string;
  name: string;
  execution_order: number;
  status: 'planned' | 'active' | 'completed' | 'on_hold' | 'skipped';
  planned_start: string | null;
  planned_end: string | null;
  started_at: string | null;
  completed_at: string | null;
  responsible_id: string | null;
  description: string | null;
  completion_criteria: string[];
  is_overdue: boolean;
  planned_duration_days: number | null;
  assignee_ids: string[];
}
