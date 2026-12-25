import { DateField } from '@/shared/ui/DateField';
import { ActionButton } from '@/shared/ui/ActionButton';
import { Plus, Trash2, Copy } from 'lucide-react';
import type { useContractsTabModel } from '../model/useContractsTabModel';
import { ContractSelect } from './ContractSelect';
import { CONTRACT_TYPES, CONTRACT_STATUSES, CONTRACT_PERIODS, CONTRACT_RATES_TYPES, CONTRACT_RATES_MEASUREMENT } from '../model/config';
import { isInvalidContractRate } from '../lib/helpers';

export function ContractForm({model:m}:{model:ReturnType<typeof useContractsTabModel>}) {
  const {form:f,setForm,rates,setRate,saving}=m;
  const change = (key:keyof typeof f) => (value:string)=>setForm(prev=>({...prev,[key]:value}));
  return <div ref={m.formRef} className="work-panel work-stack scroll-mt-24">
    <div className="work-row"><h2>{m.editingId?'Редактирование договора':'Новый договор'}</h2>
      <button className="work-choice" onClick={m.resetForm} disabled={saving}>Отмена</button>
    </div>
    <fieldset disabled={saving} className="work-stack min-w-0">
      <label className="work-label">Название договора *
        <input className="work-input" maxLength={512} value={f.name} placeholder="Номер и название" onChange={e=>change('name')(e.target.value)}/>
      </label>
      <div className="work-grid">
        <ContractSelect label="Вид" required options={CONTRACT_TYPES} value={f.type} onChange={change('type')}/>
        <ContractSelect label="Статус" required options={CONTRACT_STATUSES} value={f.status} onChange={change('status')}/>
      </div>
      <div className="work-grid">
        <div className="work-label">Начало действия *<DateField label="Начало действия" value={f.date_start} onChange={change('date_start')}/></div>
        <div className="work-label">Окончание<DateField label="Окончание" min={f.date_start||undefined} value={f.date_end} onChange={change('date_end')}/></div>
        <ContractSelect label="Период оплаты" options={['Без периода',...CONTRACT_PERIODS]} value={f.period||'Без периода'} onChange={v=>change('period')(v==='Без периода'?'':v)}/>
        <label className="work-label">Сумма, ₽<input className="work-input" inputMode="decimal" placeholder="Не указана" value={f.sum} onChange={e=>change('sum')(e.target.value)}/></label>
      </div>
      <div className="work-row border-t border-[var(--border-color)] pt-5">
        <h2>Ставки · {rates.length}</h2>
        <button className="work-choice" onClick={m.addRate}><Plus size={16}/>Добавить ставку</button>
      </div>
      {!rates.length && <p className="work-muted">Можно сохранить договор без ставок. Для работы по лимиту добавьте ставки до и после превышения.</p>}
      {rates.map((r,i)=>{
        const hours = f.type==='ИТС'?'hours_its':f.type==='Сопровождение'?'hours_subscription':null;
        return <section key={i} className="rounded-xl bg-[var(--hover-1)] p-4 work-stack">
          <div className="work-row"><strong>Ставка {i+1}</strong>
            <div className="flex gap-2"><button className="work-choice" onClick={()=>m.setRates(prev=>[...prev,{...r}])}><Copy size={15}/>Повторить</button>
            <button className="work-choice" aria-label={'Удалить ставку '+(i+1)} onClick={()=>m.removeRate(i)}><Trash2 size={16}/></button></div>
          </div>
          <div className="work-grid">
            <ContractSelect label="Правило" options={CONTRACT_RATES_TYPES} value={r.type_rate} onChange={v=>setRate(i,{type_rate:v})}/>
            <ContractSelect label="Единица" options={CONTRACT_RATES_MEASUREMENT} value={r.unit_measurement_rate} onChange={v=>setRate(i,{unit_measurement_rate:v})}/>
            <label className="work-label">Цена за {r.unit_measurement_rate==='Дни'?'день':'час'}, ₽ *
              <input inputMode="decimal" className="work-input" value={Number.isNaN(r.rate)?'':r.rate}
                onChange={e=>setRate(i,{rate:e.target.value})} placeholder="0,00"/>
              {m.rateValidationAttempted && isInvalidContractRate(r) && <span role="alert">Укажите цену от 0 ₽</span>}
            </label>
            {hours && r.type_rate!=='Фиксированная' && <label className="work-label">Лимит, ч
              <input type="number" min={0} step={1} className="work-input" value={r[hours]??''}
                onChange={e=>setRate(i,{[hours]:e.target.value===''?null:Number(e.target.value)})}/>
            </label>}
          </div>
        </section>})}
    </fieldset>
    {m.formError && <p className="work-error" role="alert">{m.formError}</p>}
    <div className="work-row"><span className="work-muted">{f.date_end?'До '+m.fmtDate(f.date_end):'Без даты окончания'}</span>
      <ActionButton variant="save" onClick={m.handleSave} disabled={saving}>{saving?'Сохранение…':'Сохранить договор'}</ActionButton>
    </div>
  </div>;
}