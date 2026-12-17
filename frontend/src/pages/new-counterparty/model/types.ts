/* ═══════════════════════════════════════════════════════════════════
   DUPLICATES
   ═══════════════════════════════════════════════════════════════════ */
export interface BranchFormData {
  name: string;
  legal_name: string;
  kpp: string;
  okpo: string;
  phone: string;
  email: string;
  address: string;
}

/* ═══════════════════════════════════════════════════════════════════
   BACKEND ERRORS
   ═══════════════════════════════════════════════════════════════════ */
export interface FieldError {
  field: string;
  message: string;
}

export interface LinkedProduct {
  product: any;
  environment: string;
  is_primary: boolean;
}
