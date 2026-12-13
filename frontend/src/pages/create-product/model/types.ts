/* ═══════════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════════ */
export type ProductCategory =
  | 'ERP'
  | 'WEB'
  | 'MOBILE'
  | 'API'
  | 'DESKTOP'
  | 'HARDWARE'
  | 'OTHER';

type ProductStatus =
  | 'active'
  | 'beta'
  | 'deprecated';

export interface ProductForm {
  name: string;
  vendor: string;
  category: ProductCategory | '';
  description: string;
  version: string;
  status: ProductStatus;
  attributes: Record<string, any>;
}
