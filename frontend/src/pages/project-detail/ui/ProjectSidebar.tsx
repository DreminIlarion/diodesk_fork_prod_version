import { ContactLink, CopyField } from '@/shared/ui/CopyValue';
import { Link } from 'react-router-dom';
import { Users, ArrowUpRight, Building2, Mail, Phone, MapPin } from 'lucide-react';
import type { Counterparty, Project } from '@/entities/types';
import type { UserDisplay } from '../model/types';
import { Avatar } from './Avatar';

function Company({ company }: { company: Counterparty }) {
  function phone(number:string) {
    return <ContactLink href={"tel:"+number} className="pd-contact"><Phone/>{number}</ContactLink>;
  }
  const contacts = company.contact_persons?.length
    ? company.contact_persons
    : company.contact_person
      ? [company.contact_person]
      : [];
  return (
    <section className="pd-panel pd-company">
      <h2><Building2 size={20} />Контрагент</h2>
      <Link
        className="pd-company-link"
        to={`/counterparties/${company.id}`}
        title="Открыть карточку контрагента"
      >
        <span>
          {company.name.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <strong>{company.name}</strong>
          {company.legal_name && company.legal_name !== company.name && <small>{company.legal_name}</small>}
        </div>
        <ArrowUpRight size={18} />
      </Link>
      {(company.inn || company.kpp) && (
        <dl className="pd-tax">
          {company.inn && (
            <div>
              <dt>ИНН</dt>
              <dd>
                <CopyField value={company.inn}/>
              </dd>
            </div>
          )}
          {company.kpp && (
            <div>
              <dt>КПП</dt>
              <dd><CopyField value={company.kpp}/></dd>
            </div>
          )}
        </dl>
      )}

      {company.phone && phone(company.phone)}
      {company.email && (
        <ContactLink className="pd-contact" href={'mailto:' + company.email}>
          <Mail />
          {company.email}
        </ContactLink>
      )}
      {company.address && (
        <div className="pd-contact">
          <MapPin />
          <CopyField value={company.address}/>
        </div>
      )}
      {contacts.length > 0 && (
        <details>
          <summary>Контактные лица · {contacts.length}</summary>
          {contacts.map((c) => (
            <div key={c.id} className="pd-person">
              <strong>{c.full_name}</strong>
              {c.position && <small>{c.position}</small>}
              {c.email && (
                <ContactLink className="pd-contact" href={'mailto:' + c.email}>
                  <Mail />
                  {c.email}
                </ContactLink>
              )}
              {c.phone && phone(c.phone)}
            </div>
          ))}
        </details>
      )}
    </section>
  );
}

function Person({ user, role }: { user: UserDisplay | null; role: string }) {
  if (!user) return null;
  return (
    <div className="pd-person-row">
      <Avatar src={user.avatarUrl} name={user.name} size="md" />
      <div>
        <small>{role}</small>
        {user.email ? (
          <ContactLink href={'mailto:' + user.email} title={user.email}>
            {user.name}
          </ContactLink>
        ) : (
          <strong>{user.name}</strong>
        )}
      </div>
    </div>
  );
}

export function ProjectSidebar({
  project,
  company,
  owner,
  creator,
  contributors,
}: {
  project: Project;
  company: Counterparty | null;
  owner: UserDisplay | null;
  creator: UserDisplay | null;
  contributors: (UserDisplay & { id: string })[];
}) {
  const same = project.owner_id === project.created_by;
  return (
    <aside className="pd-stack">
      {company ? (
        <Company company={company} />
      ) : (
        <section className="pd-panel">
          <h2><Building2 size={20} />Контрагент</h2>
          <p>{project.counterparty_id ? 'Данные контрагента недоступны' : 'Контрагент не указан'}</p>
        </section>
      )}
      <section className="pd-panel">
        <h2><Users size={20} />Команда проекта</h2>
        <Person user={owner} role={same ? 'Владелец и создатель' : 'Владелец'} />
        {!same && <Person user={creator} role="Создатель" />}
        {contributors.length > 0 && <details className="pd-contributors">
          <summary>Участники · {contributors.length}</summary>
          {contributors.map(member => <Person key={member.id} user={member} role="Участник"/>)}
        </details>}
      </section>
    </aside>
  );
}
