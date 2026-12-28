import { useState } from 'react';
import { ChevronDown, Pencil, Unlink } from 'lucide-react';
import type { ProductLink } from '@/entities/product/linked';
import { ATTRIBUTE_LABELS } from '@/entities/product/attributeLabels';
import { ProductIdentity } from '@/entities/product/ProductIdentity';
import { attributeValue } from '@/entities/product/attributeValues';
import { CopyValue } from '@/shared/ui/CopyValue';
import { ActionButton } from '@/shared/ui/ActionButton';
import { counterpartiesApi } from '@/entities/api/client';
import { getAttrLabel, formatAttrValue } from '../lib/helpers';
import './linkedProduct.css';



export function LinkedProduct({link,company,expanded,toggle}:{
  link:ProductLink; company:string; expanded:boolean; toggle:()=>void;
}) {
  const {product,serial_number:serial} = link;
  const [mode,setMode] = useState<'view'|'edit'|'unlink'>('view');
  const [draft,setDraft] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const attrs = Object.entries(product.attributes ?? {}).filter(([,v])=>v!=null && v!=='' && (!Array.isArray(v)||v.length));
  function cancel() { setError('');setMode('view'); }
  async function submit() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if(mode==='unlink') await counterpartiesApi.unlinkProduct(company,link.id);
      else if(mode==='edit' && draft.trim()) await counterpartiesApi.updateProductLink(company,link.id,{serial_number:draft.trim()});
      cancel();
    } catch {
      setError(mode==='edit'?'Не удалось сохранить номер. Проверьте значение.':'Не удалось отвязать продукт. Повторите попытку.');
    } finally {setBusy(false)}
  }
  return <article className="cp-license" data-category={product.category}>
    <button className="cp-product-title" aria-expanded={expanded} onClick={toggle}>
      <ProductIdentity product={product}/>
    </button>
    <div className="cp-serial">
      {mode==='edit' ? <form onSubmit={e=>{e.preventDefault();void submit()}}>
        <label>Серийный номер<input autoFocus className="work-input" required value={draft} disabled={busy}
          onChange={e=>setDraft(e.target.value)}/></label>
        <ActionButton type="submit" variant="save" disabled={busy||!draft.trim()||draft.trim()===serial}>Сохранить</ActionButton>
        <button type="button" disabled={busy} onClick={cancel}>Отмена</button>
      </form> : <>
        <div><small>Серийный номер</small>{serial?<CopyValue value={serial}>{serial}</CopyValue>:<span>Не указан</span>}</div>
        {mode==='view' && <button className="cp-number-edit" onClick={()=>{setDraft(serial??'');setMode('edit')}}><Pencil size={15}/>{serial?'Изменить':'Указать'}</button>}
      </>}
    </div>
    <div className="cp-product-actions">
      <button aria-expanded={expanded} onClick={toggle}><ChevronDown size={17}/>{expanded?'Свернуть':'Подробнее'}</button>
      {mode==='view' && <button onClick={()=>setMode('unlink')}><Unlink size={15}/>Отвязать</button>}
    </div>
    {mode==='unlink' && <div className="cp-unlink">
      <p>Отвязать продукт от контрагента? В каталоге он останется.</p>
      <button disabled={busy} onClick={cancel}>Отмена</button>
      <button disabled={busy} onClick={()=>void submit()}>Подтвердить отвязку</button>
    </div>}
    {error && <p role="alert" className="work-error">{error}</p>}
    {expanded && <div className="cp-spec">
      {product.description && <p>{product.description}</p>}
      <dl>
        {product.registration_number && <div><dt>Регистрационный номер</dt><dd><CopyValue value={product.registration_number}>{product.registration_number}</CopyValue></dd></div>}
        {attrs.map(([k,v])=><div key={k}><dt>{ATTRIBUTE_LABELS[k] || getAttrLabel(k)}</dt><dd>{attributeValue(k,formatAttrValue(v))}</dd></div>)}
      </dl>
      {!product.description && !product.registration_number && !attrs.length && <p>Дополнительные сведения не заполнены.</p>}
    </div>}
  </article>;
}
