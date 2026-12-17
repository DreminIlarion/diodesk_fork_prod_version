import { Pagination } from '@/shared/ui/Pagination';
import { ChevronDown, ChevronUp, Pencil, Unlink, Trash2 } from 'lucide-react';
import type { useContractsTabModel } from '../model/useContractsTabModel';

export function ContractList({model:m}:{model:ReturnType<typeof useContractsTabModel>}) {
  if (m.loading) return <p role="status">Загружаем договоры…</p>;
  if (m.error) return <button className="work-choice" onClick={m.load}>{m.error} · Повторить</button>;
  if (!m.contracts.length) return <section className="work-panel"><h2>Пока нет договоров</h2>
    <p className="work-muted">{m.projectId?'Выберите существующий договор контрагента или создайте новый.':'Добавьте договор, чтобы указать условия оплаты и ставки.'}</p></section>;
  return <div className="work-stack">
    {m.contracts.map(c=>{
      const open = m.expandedId===c.id;
      const rates = c.rates ?? [];
      return <article className="work-panel" key={c.id}>
        <button className="work-row w-full text-left" aria-expanded={open} onClick={()=>m.setExpandedId(open?null:c.id)}>
          <span className="flex-1 min-w-0 break-words">
            <span className="block work-muted">{c.type} · {c.status}</span>
            <strong className="work-heading">{c.name}</strong>
            <span className="block work-muted mt-1">{m.fmtDate(c.date_start)} — {c.date_end?m.fmtDate(c.date_end):'без срока'}</span>
          </span>
          <span className="text-right"><strong>{m.formatMoney(c.sum) || 'Сумма не указана'}</strong>
            <small className="block work-muted">{c.period || 'Без периода'} · Ставки {rates.length}</small></span>
          {open?<ChevronUp size={18}/>:<ChevronDown size={18}/>}
        </button>
        {open && <div className="work-stack mt-5">
          {!rates.length && <span className="work-muted">Ставки не указаны</span>}
          {rates.map((r,i)=><div key={r.id||i} className="work-row border-t border-[var(--border-color)] pt-3">
            <span>{r.type_rate}
              {r.hours_subscription!=null && <small className="block work-muted">Обслуживание · {r.hours_subscription} ч</small>}
              {r.hours_its!=null && <small className="block work-muted">ИТС · {r.hours_its} ч</small>}
            </span>
            <strong>{m.formatMoney(r.rate)} / {r.unit_measurement_rate==='Часы'?'ч':r.unit_measurement_rate==='Дни'?'день':r.unit_measurement_rate}</strong>
          </div>)}
          {m.deleteError && <p role="alert" className="work-error">{m.deleteError}</p>}
          {m.confirmDeleteId===c.id ? <div className="work-row">
            <strong>{m.projectId?'Убрать из проекта? Договор останется у контрагента.':'Удалить договор «'+c.name+'»?'}</strong>
            <button disabled={!!m.deletingId} className="work-choice" onClick={()=>m.setConfirmDeleteId(null)}>Отмена</button>
            <button disabled={!!m.deletingId} className="work-choice" onClick={()=>m.handleDelete(c.id)}>Подтвердить</button>
          </div>:<div className="work-row">
            <button className="work-choice" onClick={()=>m.startEdit(c)}><Pencil size={15}/>Изменить условия</button>
            <button className="work-choice" onClick={()=>{m.setDeleteError(null);m.setConfirmDeleteId(c.id)}}>
              {m.projectId?<><Unlink size={15}/>Отвязать от проекта</>:<><Trash2 size={15}/>Удалить</>}
            </button>
          </div>}
        </div>}
      </article>
    })}
    <Pagination page={m.page} totalPages={m.totalPages} onChange={m.setPage} />
  </div>;
}