import { useState } from 'react';
import { Clock3, Mail, Send, Check } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { ROLES } from '../model/config';
import type { InvitationsModel } from '../model/useInvitationsModel';
import { CounterpartyDropdown } from './CounterpartyDropdown';
import { ContactPersonPicker } from './ContactPersonPicker';
import { InvitationDialog } from './InvitationDialog';

export function SendInvitationForm({ model: m }: { model: InvitationsModel }) {
  const [touched, setTouched] = useState(false);
  const invalid = touched && !!m.email && !m.validEmail;
  return <InvitationDialog title="Новое приглашение" busy={m.sending} close={() => m.setFormOpen(false)}
    action={<ActionButton type="submit" form="iv-send" disabled={!m.isFormValid || m.sending}>
      <Send size={17}/>{m.sending ? 'Отправляем…' : 'Отправить приглашение'}
    </ActionButton>}>
    <form id="iv-send" onSubmit={event => { event.preventDefault(); void m.handleSend(); }}>
      <fieldset disabled={m.sending}>
        <label htmlFor="iv-email">Электронная почта</label>
        <div className="iv-input"><Mail size={18}/>
          <input type="email" id="iv-email" required autoComplete="off" placeholder="name@company.ru"
            aria-invalid={invalid} value={m.email} onBlur={() => setTouched(true)}
            onChange={e => { m.setEmail(e.target.value); m.setError(''); }}/>
        </div>
        {invalid && <p role="alert">Проверьте адрес, например name@company.ru</p>}
        <fieldset className="iv-roles">
          <legend>Роль пользователя</legend>
          {ROLES.map(r => <label key={r.value}>
            <input type="radio" name="role" required checked={m.role === r.value} onChange={() => m.selectRole(r.value)}/>
            {r.icon}<span><b>{r.label}</b><small>{r.desc}</small></span>
            <i>{m.role === r.value && <Check size={12}/>}</i>
          </label>)}
        </fieldset>
        {m.needsCounterparty && <div className="iv-client">
          <strong>Контрагент</strong>
          {m.companyError ? <button type="button" onClick={m.loadCounterparties}>Загрузить компании повторно</button>
            : m.companyLoading ? <p>Загружаем компании…</p>
            : !m.counterparties.length ? <p>Сначала добавьте контрагента в справочник.</p>
            : <CounterpartyDropdown value={m.counterpartyId} onChange={m.selectCompany} counterparties={m.counterparties}/>}
          {m.counterpartyId && <ContactPersonPicker key={m.counterpartyId} value={m.contactPersonId}
            options={m.contactPersons} loading={m.contactPersonsLoading} error={m.contactPersonsError}
            onChange={m.setContactPersonId} onRetry={m.loadContactPersons}/>}
        </div>}
        <p className="iv-hint"><Clock3 size={16}/>Ссылка для регистрации действует 7 дней.</p>
        {m.error && <p role="alert">{m.error}</p>}
      </fieldset>
    </form>
  </InvitationDialog>;
}
