// ═══════════════════════════════════════════════════════════════════════════
// ТИПЫ (точно под бэк)
// ═══════════════════════════════════════════════════════════════════════════
type WorklogStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

type TimesheetStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'partially_approved';

export interface Worklog {
  id: string;
  created_at: string;
  updated_at: string;
  timesheet_id: string | null;
  ticket_id: string | null;
  task_id: string | null;
  user_id: string;
  hours_spent: string;
  entry_date: string;
  description: string;
  status: WorklogStatus;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
}

export interface Timesheet {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  period_start: string;
  period_end: string;
  name: string;
  counterparty_id: string | null;
  project_id: string | null;
  status: TimesheetStatus;
  total_hours: string;
  approved_hours: string;
  pending_hours: string;
  draft_hours: string;
  worklogs_count: number;
  worklog_ids: string[];
  submitted_at: string | null;
  approved_at: string | null;
  approved_by: string | null;
}

export interface Task {
  id: string;
  title: string;
  ticket_id: string | null;
  ticket_number?: number;
  ticket_title?: string;
  project_id: string | null;
  project_name?: string;
  counterparty_id: string | null;
  counterparty_name?: string;
  assignee_id: string | null;
  status: 'open' | 'in_progress' | 'done';
}

// ═══════════════════════════════════════════════════════════════════════════
// ОСНОВНОЙ КОМПОНЕНТ
// ═══════════════════════════════════════════════════════════════════════════
export type ViewMode = 'my_time' | 'timesheets';
