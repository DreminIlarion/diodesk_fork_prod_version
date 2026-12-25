import { ContactLink, CopyField } from '@/shared/ui/CopyValue';
import { ArrowUpRight, Mail, MapPin, Phone, Users, ContactRound } from 'lucide-react';
import type { Counterparty } from '@/entities/types';
import type { useCounterpartyDetailModel } from '../model/useCounterpartyDetailModel';

type Props = { model: ReturnType<typeof useCounterpartyDetailModel> & { counterparty: Counterparty } };

function Channels({ phone, email }: { phone?: string | null; email?: string | null }) {
  return (
    <>
      {phone && <ContactLink className="pd-contact" href={`tel:${phone}`}><Phone />{phone}</ContactLink>}
      {email && <ContactLink className="pd-contact" href={`mailto:${email}`}><Mail />{email}</ContactLink>}
    </>
  );
}

export function CounterpartySidebar({ model }: Props) {
  const { counterparty, setActiveTab, customers, branches, canAddBranch } = model;
  const { phone, email, address, contact_persons, contact_person } = counterparty;
  const persons = contact_persons?.length ? contact_persons : contact_person ? [contact_person] : [];

  return (
    <aside className="pd-stack">
      <section className="pd-panel pd-company">
        <h2><ContactRound size={20} />Контактные данные</h2>
        <Channels phone={phone} email={email} />
        {address && <div className="pd-contact"><MapPin /><CopyField value={address}/></div>}
        {!phone && !email && !address && <p>Контактные данные не указаны</p>}
      </section>
      <section className="pd-panel pd-company">
        <div className="pd-between">
          <h2><Users size={20} />Контактные лица</h2>
          <button onClick={() => setActiveTab('contact')}>
            {persons.length ? 'Все контакты' : 'Контакты'} <ArrowUpRight size={15} />
          </button>
        </div>
        {persons.slice(0, 2).map(person => (
          <div className="cp-person" key={person.id}>
            <strong>{person.full_name}</strong>
            {person.position && <small>{person.position}</small>}
            <Channels phone={person.phone} email={person.email} />
          </div>
        ))}
        {!persons.length && <p>Контактные лица пока не добавлены</p>}
        <button className="cp-row" onClick={() => setActiveTab('customers')}>
          Сотрудники <span>{customers.length}</span><ArrowUpRight size={16} />
        </button>
        {canAddBranch && (
          <button className="cp-row" onClick={() => setActiveTab('branches')}>
            Подразделения <span>{branches.length}</span><ArrowUpRight size={16} />
          </button>
        )}
      </section>
    </aside>
  );
}
