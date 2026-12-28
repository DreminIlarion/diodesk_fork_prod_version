import { Package } from 'lucide-react';
import type { Product } from './ProductCard';
import { catMeta, statusLabel } from './presentation';
import './identity.css';

export function ProductIdentity({product}:{product:Product}) {
  const cat = catMeta(product.category);
  const Icon = cat?.icon ?? Package;
  return <>
    <span className="pi-kind"><i><Icon size={21}/></i>{cat?.label || product.category || 'Продукт'}</span>
    <span className="pi-state" data-status={product.status}>{product.status==='archived'?'В архиве':statusLabel(product.status)}</span>
    <strong className="pi-title">{product.name || product.display_name}</strong>
    <span className="pi-meta">
      {product.vendor && <span>{product.vendor}</span>}
      {product.version && <span>Версия {product.version}</span>}
    </span>
  </>;
}
