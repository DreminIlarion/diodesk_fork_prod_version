/* ==========================================================================
   SELECT TYPES
   ========================================================================== */
export interface TicketOption {
  id: string;
  number: string;
  title: string;
}

export interface UserOption {
  id: string;
  full_name?: string;
  username?: string;
  email: string;
  avatar_url?: string | null;
}
