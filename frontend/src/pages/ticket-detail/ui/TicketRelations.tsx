import { ContactLink } from '@/shared/ui/CopyValue';
import { Link } from 'react-router-dom';
import { Building2, ChevronRight, FolderOpen, Mail, Milestone, Phone } from 'lucide-react';
import type { TicketModel } from './StatusField';
import './ticketRelations.css';

export function TicketRelations({model}: {model: TicketModel}) {
  const {counterparty: company, project, loadingProject, ticketStage: stage,
    STAGE_STATUS_LABELS, user, isStaff} = model;
  const ownCompany = !isStaff && company && user?.counterparty_id === company.id;
  return <div className="td-relations">
    {company ? <>
      <Link to={ownCompany ? '/my-company' : '/counterparties/' + company.id} state={{fromTicket:true}}>
        <Building2 size={19}/>
        <span><strong>Контрагент</strong>
          <span className="td-relation-name">{company.name}</span>
          {company.legal_name && company.legal_name !== company.name && <span>{company.legal_name}</span>}
          {company.inn && <span>ИНН {company.inn}</span>}
        </span>
        <ChevronRight size={17}/>
      </Link>
      {(company.phone || company.email) && <div className="td-contacts">
        {company.phone && <ContactLink href={'tel:' + company.phone}><Phone size={15}/>{company.phone}</ContactLink>}
        {company.email && <ContactLink href={'mailto:' + company.email}><Mail size={15}/>{company.email}</ContactLink>}
      </div>}
    </> : <p>Контрагент не указан</p>}
    {loadingProject ? <p>Загружаем проект…</p> : project && <>
      <Link to={'/projects/' + project.id} state={{fromTicket:true}} title={project.description || undefined}>
        <FolderOpen size={19}/>
        <span><strong>Проект</strong>
          <span className="td-relation-name">{project.name || 'Без названия'}</span>
          <span>{project.key && project.key + ' · '}{project.status === 'active' ? 'Активен' : 'Архив'}</span>
        </span>
        <ChevronRight size={17}/>
      </Link>
      {stage && <Link to={'/projects/' + project.id + '/stages?stage_id=' + stage.id} state={{fromTicket: true}}>
        <Milestone size={19}/>
        <span><strong>Этап {stage.execution_order}</strong>
          <span className="td-relation-name">{stage.name}</span>
          <span>{STAGE_STATUS_LABELS[stage.status] || stage.status}
            {stage.planned_end && ' · до ' + new Date(stage.planned_end).toLocaleDateString('ru-RU')}
          </span>
        </span>
        <ChevronRight size={17}/>
      </Link>}
    </>}
  </div>;
}
