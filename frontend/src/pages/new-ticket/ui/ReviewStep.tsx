import { Building2, File, FolderOpen, User, Milestone, Pencil, BriefcaseBusiness, TicketCheck } from 'lucide-react';
import { LocalImage, RemoteImage, renderInlineFormatting } from '@/entities/ticket/ui/TicketDescriptionContent';
import type { useNewTicketModel } from '../model/useNewTicketModel';

export function ReviewStep({ model: m }: { model: ReturnType<typeof useNewTicketModel> }) {
  const { actualReporter: reporter, currentPriority: priority, currentType: type, selectedProject: project,
    selectedStage: stage, generalFiles: files, workType, tags } = m;
  const company = m.isCustomer ? m.customerCounterparty : m.selectedCounterparty;
  const edit = (step: 1 | 2, label: string) => <button type="button" className="compose-edit"
    disabled={m.submitting} aria-label={'Изменить ' + label} onClick={()=>m.setStep(step)}>
    <Pencil size={15}/>Изменить
  </button>;

  return <div className="compose-review">
    <article className="compose-panel compose-proof">
      <div className="compose-heading">
        <h2><TicketCheck size={21}/>{m.isCustomer ? 'Ваше обращение' : 'Проверка заявки'}</h2>
        {edit(1,'тему и описание')}
      </div>
      <h3>{m.title}</h3>
      <div className="compose-copy">
        {m.descriptionBlocks.map(block => {
          if (block.type === 'text') return block.value.trim()
            ? <div key={block.id}>{renderInlineFormatting(block.value)}</div> : null;
          if (block.localFile) return <LocalImage key={block.id} file={block.localFile}/>;
          if (block.attachmentId) return <RemoteImage key={block.id} attachmentId={block.attachmentId}/>;
          return null;
        })}
      </div>
      {files.length>0 && <section className="compose-files">
        <strong>Вложения · {files.length}</strong>
        {files.map(({id,file})=><div key={id}><File size={18}/><span>{file.name}</span><small>{m.formatFileSize(file.size)}</small></div>)}
      </section>}
    </article>
    <aside>
      <section className="compose-panel">
        <div className="compose-heading"><h2>Параметры</h2>{edit(2,'тип, приоритет и теги')}</div>
        <dl>
          {type && <div><dt>Тип заявки</dt><dd><type.icon size={18} className={type.color}/>{type.label}</dd></div>}
          {priority && <div><dt>Приоритет</dt><dd><priority.icon size={21} className={priority.iconColor}/>{priority.label}</dd></div>}
        </dl>
        {!!tags.length && <div className="compose-chips">{tags.map(t=><span key={t.name}><i style={{background:t.color}}/>{t.name}</span>)}</div>}
      </section>
      <section className="compose-panel">
        <div className="compose-heading"><h2>{m.isCustomer?'От кого':'Инициатор и проект'}</h2>{edit(1,'данные обращения')}</div>
        <dl>
          {reporter && <div><dt>Инициатор</dt><dd><User size={17}/>{m.uName(reporter)}</dd>
            {reporter.email && reporter.email!==m.uName(reporter) && <small>{reporter.email}</small>}</div>}
          {m.ticketViewType==='company' ? <div><dt>Источник</dt><dd><Building2 size={17}/>Внутренняя заявка</dd></div>
            : company && <div><dt>Контрагент</dt><dd><Building2 size={17}/>{m.cpName(company)}</dd></div>}
          <div><dt>Проект</dt><dd><FolderOpen size={17}/>{project?.name || 'Без проекта'}</dd></div>
          {stage && <div><dt>Этап</dt><dd><Milestone size={17}/>{stage.execution_order}. {stage.name}</dd></div>}
          {workType && <div><dt>Вид работ</dt><dd><BriefcaseBusiness size={17}/>{workType}</dd></div>}
        </dl>
      </section>
    </aside>
  </div>;
}
