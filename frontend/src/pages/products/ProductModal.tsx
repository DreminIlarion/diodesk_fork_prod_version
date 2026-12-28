import { ProductOwners } from './ProductOwners';
import { CopyValue } from '@/shared/ui/CopyValue';
import { displayText } from '@/shared/lib/displayText';
import { attributeValue } from '@/entities/product/attributeValues';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { productsApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { ActionButton } from '@/shared/ui/ActionButton';
import { Package, Pencil, X } from 'lucide-react';
import type { Product } from '@/entities/product/ProductCard';
import { catMeta, statusLabel, statusMeta } from '@/entities/product/presentation';
import './product-detail.css';

import {useNavigate} from 'react-router-dom';
import { ATTRIBUTE_LABELS } from '@/entities/product/attributeLabels';

const getAttrLabel = (k: string) => ATTRIBUTE_LABELS[k] || k.replace(/_/g, ' ');
const formatAttrValue = (key: string, v: unknown): string => {
  if (v === true) return 'Да';
  if (v === false) return 'Нет';
  if (Array.isArray(v)) return v.join(', ');
  if (['ssl_expiry_date', 'warranty_expiry'].includes(key)) return String(v).split('-').reverse().join('.');
  return attributeValue(key, String(v));
};

export function ProductModal({product,onClose}:{product:Product;onClose:()=>void}) {
  const navigate=useNavigate();
  const client = useQueryClient();
  const canEdit = useAuthStore(s => s.user?.roles?.some(role =>
    ['admin', 'support_manager', 'support_agent'].includes(role)));
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(product.registration_number ?? '');
  const number = value.trim();
  const update = useMutation({
    mutationFn: (next: string) => productsApi.updateRegistrationNumber(product.id, next),
    onSuccess: updated => {
      setValue(updated.registration_number ?? '');
      client.setQueryData(['products','detail',updated.id],updated);
      setEditing(false);
      void client.invalidateQueries({ queryKey: ['products', 'list'] });
      void client.invalidateQueries({ queryKey: ['counterparties', 'detail'],
        predicate: q => q.queryKey[3] === 'products' });
    },
  });
  const cancel = () => {
    if (update.isPending) return;
    if (editing) setEditing(false);
    else onClose();
  };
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
      onCancel={event => { event.preventDefault(); cancel(); }} onClick={event => { if (event.target === event.currentTarget) cancel(); }}>
      <header>
        <span className={`catalog-icon ${category?.bg ?? ''} ${category?.color ?? ''}`}><Icon size={22}/></span>
        <div>
          <div className="product-classification">
            {category?.label ?? product.category}
            <span className={`catalog-status ${statusMeta(product.status)?.color ?? ''}`}>{statusLabel(product.status)}</span>
          </div>
          <h2 id="product-name">{product.name || product.display_name}</h2>
        </div>
        <button type="button" aria-label="Закрыть" disabled={update.isPending} onClick={cancel}><X size={20}/></button>
      </header>
      <div className="product-body">
        <div className="product-overview"><h3>О продукте</h3>
        {canEdit && !editing && product.status!=='archived' && <ActionButton variant="edit" onClick={()=>navigate('/products/'+product.id+'/edit',{state:{fromCatalog:true}})}>
          <Pencil size={16}/>Редактировать продукт
        </ActionButton>}
        </div>
        <dl className="product-facts">
          <div><dt>Вендор</dt><dd>{product.vendor || 'Не указан'}</dd></div>
          <div><dt>Версия</dt><dd>{product.version || 'Не указана'}</dd></div>
          {(canEdit || product.registration_number) && (
            <div className="product-number">
              <dt>Регистрационный номер</dt>
              <dd>
                {editing ? (
                  <form onSubmit={event => {
                    event.preventDefault();
                    if (number && number !== product.registration_number && !update.isPending) update.mutate(number);
                  }}>
                    <input autoFocus aria-label="Регистрационный номер" value={value}
                      disabled={update.isPending} required onChange={event => {
                        setValue(event.target.value);
                        if (update.isError) update.reset();
                      }}/>
                    <div className="flex flex-wrap gap-2">
                      <ActionButton type="submit" variant="save"
                        disabled={!number || number === product.registration_number || update.isPending}>
                        {update.isPending ? 'Сохраняем…' : 'Сохранить'}
                      </ActionButton>
                      <ActionButton type="button" onClick={cancel} disabled={update.isPending}>Отмена</ActionButton>
                    </div>
                    {update.isError && <p role="alert">{isAxiosError(update.error) && update.error.response?.status === 409
                      ? 'Такой номер уже используется другим продуктом.' : 'Не удалось сохранить номер. Проверьте значение и повторите попытку.'}</p>}
                  </form>
                ) : (
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    {product.registration_number ? <CopyValue value={product.registration_number}>{product.registration_number}</CopyValue> : 'Не указан'}
                    {canEdit && <ActionButton type="button" variant="edit" aria-label="Изменить регистрационный номер"
                      onClick={() => { update.reset(); setValue(product.registration_number ?? ''); setEditing(true); }}>
                      <Pencil size={16}/>Изменить
                    </ActionButton>}
                  </div>
                )}
              </dd>
            </div>
          )}
        </dl>
        {product.description && <section><h3>Описание</h3><p>{product.description}</p></section>}
        {canEdit && <ProductOwners id={product.id}/>}
        {entries.length > 0 && (
          <section>
            <h3>Характеристики</h3>
            <dl className="product-specs">
              {entries.map(([key, value]) => (
                <div key={key}><dt>{displayText(getAttrLabel(key))}</dt><dd>{displayText(formatAttrValue(key, value))}</dd></div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </dialog>
  );
}
