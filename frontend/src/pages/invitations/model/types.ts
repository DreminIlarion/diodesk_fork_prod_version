import type { UserRole } from '@/entities/types';

// ─── Роли ─────────
export interface RoleOption {
  value: UserRole;
  label: string;
  desc: string;
  icon: React.ReactNode;
  color: string;
  borderColor: string;
  group: 'client' | 'staff';
}

// ─── Контактное лицо (селект) ────────────────────────────────────────────────
export type InvitationContactPerson = {
  id: string;
  full_name: string;
  user_id?: string | null;
  position?: string | null;
};
