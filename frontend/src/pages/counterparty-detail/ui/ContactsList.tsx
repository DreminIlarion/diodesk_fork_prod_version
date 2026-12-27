import { singleLine } from '@/shared/lib/displayText';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { useContactsTabModel } from '../model/useContactsTabModel';
import { PhoneInput } from './PhoneInput';

export function ContactsList({ model }: { model: ReturnType<typeof useContactsTabModel> }) {
  const {editingPerson, form, set, resetForm, saving, handleSave, saveError} = model;
  const name=[form.last_name,form.first_name,form.middle_name].filter(Boolean).join(' ');
  const field=(key:keyof typeof form,label:string,example='')=>
    <label className="work-label">{label}
      <input className="work-input" value={form[key]} type={key==='email'?'email':'text'}
        placeholder={example} onChange={e=>set(key)(key==='extension'?e.target.value.replace(/\D/g,''):key==='email'?e.target.value:singleLine(e.target.value))}/>
    </label>;
  return <form className="cp-editor work-panel work-stack mb-6" onSubmit={e=>{e.preventDefault();void handleSave()}}>
    <div className="cp-editor-head"><span className="cp-monogram">{[form.first_name,form.last_name].map(v=>v?.[0]).join("").toUpperCase() || "+"}</span><div>
      <h2>{editingPerson?'Изменить контакт':'Новый контакт'}</h2>
      <span className="work-muted">{name || form.email || form.phone || 'Заполните хотя бы одно поле'}</span></div>
    </div>
    <fieldset disabled={saving} className="work-stack min-w-0">
      <div className="work-grid cp-names">{field('last_name','Фамилия')}{field('first_name','Имя')}{field('middle_name','Отчество')}</div>
      {field('position','Должность','Например, главный бухгалтер')}
      <strong className="cp-divider">Связь</strong>
      <div className="work-grid cp-reach">
        <label className="work-label">Телефон<PhoneInput className="work-input" value={form.phone} onChange={set('phone')}/></label>
        {field('extension','Добавочный')}{field('email','Электронная почта','name@company.ru')}
      </div>
      <details open={!!(editingPerson?.messengers?.telegram || editingPerson?.messengers?.vk)}>
        <summary className="cursor-pointer">Telegram и ВКонтакте</summary>
        <div className="work-grid mt-3">{field('telegram','Telegram','@username')}{field('vk','ВКонтакте')}</div>
      </details>
    </fieldset>
    {saveError && <p className="work-error" role="alert">{saveError}</p>}
    <div className="flex flex-wrap justify-end gap-3">
      <button type="button" className="work-choice" disabled={saving} onClick={resetForm}>Отмена</button>
      <ActionButton type="submit" variant="save" disabled={saving||!Object.values(form).some(v=>v.trim())}>
        {saving?'Сохранение…':editingPerson?'Сохранить изменения':'Добавить контакт'}
      </ActionButton>
    </div>
  </form>;
}