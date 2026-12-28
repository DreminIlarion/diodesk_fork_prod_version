import type { SimpleUser, CounterpartyCustomer } from '@/entities/types';
import { PROJECT_ROLES } from './config';

/* ═══════════════════════════════════════════════════════════════
   TYPES
═══════════════════════════════════════════════════════════════ */
export type TabType = 'info' | 'analytics' | 'members' | 'tickets' | 'contracts';

export type UserOption = CounterpartyCustomer | SimpleUser;

export type ProjectMember = {
  display_name?: string | null;
  avatar_url?: string | null;
  user_id: string;
  project_role: string;
  roles: string[];
  user: UserOption | null;
};

export type UserDisplay = {
  avatarUrl?: string | null;
  name: string;
  email?: string;
  isMe: boolean;
};

export type RoleValue = typeof PROJECT_ROLES[number]['value'];
