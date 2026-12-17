import { attributeValue } from '@/entities/product/attributeValues';
import { useEffect, useRef } from 'react';
import { Package, X } from 'lucide-react';
import type { Product } from '@/entities/product/ProductCard';
import { catMeta, statusLabel, statusMeta } from '@/entities/product/presentation';
import './product-detail.css';

import { ATTRIBUTE_LABELS } from '@/entities/product/attributeLabels';

const getAttrLabel = (k: string) => ATTRIBUTE_LABELS[k] || k.replace(/_/g, ' ');
const formatAttrValue = (key: string, v: unknown): string => {
  if (v === true) return 'Да';
  if (v === false) return 'Нет';
  if (Array.isArray(v)) return v.join(', ');
  if (['ssl_expiry_date', 'warranty_expiry'].includes(key)) return String(v).split('-').reverse().join('.');
  return attributeValue(key, String(v));
};

export function ProductModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const category = catMeta(product.category);
  const Icon = category?.icon ?? Package;
  const entries = Object.entries(product.attributes ?? {}).filter(
    ([, value]) => value != null && value !== '' && !(Array.isArray(value) && !value.length)
  );

  useEffect(() => {
    const element = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <dialog ref={dialog} className="product-detail" aria-labelledby="product-name"
      onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <header>
        <span className={`catalog-icon ${category?.bg ?? ''} ${category?.color ?? ''}`}><Icon size={22}/></span>
        <div>
          <div className="product-classification">
            {category?.label ?? product.category}
            <span className={`catalog-status ${statusMeta(product.status)?.color ?? ''}`}>{statusLabel(product.status)}</span>
          </div>
          <h2 id="product-name">{product.name || product.display_name}</h2>
        </div>
        <button type="button" aria-label="Закрыть" onClick={onClose}><X size={20}/></button>
      </header>
      <div className="product-body">
        <dl className="product-facts">
          <div><dt>Вендор</dt><dd>{product.vendor || 'Не указан'}</dd></div>
          <div><dt>Версия</dt><dd>{product.version || 'Не указана'}</dd></div>
          {product.registration_number && <div><dt>Регистрационный номер</dt><dd>{product.registration_number}</dd></div>}
        </dl>
        {product.description && <section><h3>Описание</h3><p>{product.description}</p></section>}
        {entries.length > 0 && (
          <section>
            <h3>Характеристики</h3>
            <dl className="product-specs">
              {entries.map(([key, value]) => (
                <div key={key}><dt>{getAttrLabel(key)}</dt><dd>{formatAttrValue(key, value)}</dd></div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </dialog>
  );
}
