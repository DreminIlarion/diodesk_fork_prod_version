import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ArrowUpRight, Building2, Check, Copy, Mail, Phone, MapPin } from 'lucide-react';
import type { Counterparty, Project } from '@/entities/types';
import type { UserDisplay } from '../model/types';
import { Avatar } from './Avatar';

function Company({ company }: { company: Counterparty }) {
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(''), 2200);
    return () => clearTimeout(timer);
  }, [feedback]);
  async function copy(value: string, label: string) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        // В локальной сети приложение может открываться по HTTP без Clipboard API.
        const input = document.createElement('textarea');
        input.value = value;
        input.style.cssText = 'position:fixed;left:-10000px;top:0';
        const previous = document.activeElement;
        document.body.appendChild(input);
        try {
          input.select();
          if (!document.execCommand('copy')) throw new Error();
        } finally {
          input.remove();
          if (previous instanceof HTMLElement) previous.focus({preventScroll:true});
        }
      }
      setFeedback(label + ' скопирован');
    } catch {
      setFeedback('Не удалось скопировать. Выделите текст и скопируйте вручную.');
    }
  }

  function phone(number: string) {
    return <button type="button" className="pd-contact pd-phone" title="Скопировать телефон"
      onClick={() => void copy(number, 'Телефон')}>
      <Phone/><span>{number}</span><Copy aria-hidden="true"/>
    </button>;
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
                {company.inn}
                <button type="button" aria-label="Скопировать ИНН" title="Скопировать ИНН" onClick={() => void copy(company.inn, 'ИНН')}>
                  {feedback === 'ИНН скопирован' ? <Check size={15} /> : <Copy size={15} />}
                </button>
              </dd>
            </div>
          )}
          {company.kpp && (
            <div>
              <dt>КПП</dt>
              <dd>{company.kpp}</dd>
            </div>
          )}
        </dl>
      )}
      {feedback && <small role="status">{feedback}</small>}
      {company.phone && phone(company.phone)}
      {company.email && (
        <a className="pd-contact" href={'mailto:' + company.email}>
          <Mail />
          {company.email}
        </a>
      )}
      {company.address && (
        <div className="pd-contact">
          <MapPin />
          {company.address}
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
                <a className="pd-contact" href={'mailto:' + c.email}>
                  <Mail />
                  {c.email}
                </a>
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
          <a href={'mailto:' + user.email} title={user.email}>
            {user.name}
          </a>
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
