import type { TicketPriority, TicketTag, TicketType } from '@/entities/types';
import { type DescriptionBlock } from '@/features/ticket-editor/TicketEditor';

export type SelectionType = 'project' | 'counterparty' | null;

export type TicketViewType = 'counterparty' | 'company';

// =============================================================================
// Types
// =============================================================================
export interface GeneralFile {
  id: string;
  file: File;
  preview?: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

export interface SimpleUser {
  id: string;
  username: string;
  full_name: string | null;
  email: string;
  role?: string;
}

export interface DraftData {
  step: number;
  title: string;
  descriptionBlocks: DescriptionBlock[];
  priority: TicketPriority;
  type: TicketType;
  tags: TicketTag[];

  ticketViewType: TicketViewType | null;

  selectionType: SelectionType;

  selectedCounterpartyId: string | null;
  selectedCounterpartyName: string | null;

  selectedStageId?: string | null;
  workType?: string;
  selectedProjectId: string | null;
  selectedProjectName: string | null;

  selectedReporterId: string | null;
  selectedReporterName: string | null;

  counterpartySearch: string;
  projectSearch: string;
  reporterSearch: string;

  savedAt: number;
  userId: string;
}
