import { ArrowUpRight, Building2, Package } from 'lucide-react';
import { catMeta, statusLabel, statusMeta } from './presentation';
import './catalog.css';

export type Product = {
  attributes?: Record<string, unknown>;
  registration_number?: string | null;
  id: string;
  name: string;
  display_name: string;
  category: string;
  status: string;
  vendor: string;
  version?: string | null;
  description?: string | null;
};

export type ProductSummary = Pick<Product, 'name' | 'vendor' | 'category' | 'version' | 'description' | 'status'>;

export function ProductCard({ product, onClick }: { product: ProductSummary; onClick?: () => void }) {
  const cat = catMeta(product.category);
  const Icon = cat?.icon ?? Package;
  const status = statusMeta(product.status);
  const content = (
    <>
      <span className="catalog-kind">
        <span className={`catalog-icon ${cat?.bg ?? 'bg-[var(--hover-2)]'} ${cat?.color ?? ''}`}><Icon size={20}/></span>
        {cat?.label ?? (product.category || 'Категория')}
      </span>
      <span className={`catalog-status ${status?.color ?? ''}`}>{statusLabel(product.status)}</span>
      <span className="catalog-copy">
        <strong>{product.name || 'Название продукта'}</strong>
        {product.description && <span>{product.description}</span>}
      </span>
      <span className="catalog-meta">
        <Building2 size={16}/>
        <span title={product.vendor}>{product.vendor || 'Вендор не указан'}</span>
        {product.version && <span title={product.version}>Версия {product.version}</span>}
      </span>
      <ArrowUpRight size={18} className="catalog-open"/>
    </>
  );
  return onClick ? (
    <button type="button" className="catalog-item" onClick={onClick} aria-haspopup="dialog">{content}</button>
  ) : (
    <div className="catalog-item">{content}</div>
  );
}

