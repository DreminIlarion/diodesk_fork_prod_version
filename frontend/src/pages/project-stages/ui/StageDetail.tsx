import { CopyField } from '@/shared/ui/CopyValue';
import { ResponsibleField } from './ResponsibleField';
import { useState } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { STATUS } from '../model/config';
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, FileText, ListChecks, PauseCircle,
  Pencil, PlayCircle, SkipForward, Trash2, UserPlus, Users, Milestone } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { ProjectStageResponse } from '@/entities/types';
import type { UsersMap } from '../model/types';
import { effectiveStatus, formatDate, formatDateTime, stageWorkdays, actualEnd, parseDate, countWorkdays } from '../lib/helpers';
import { SectionCard } from './SectionCard';
import { AssigneesModal } from './AssigneesModal';
import { StatusBadge } from './StatusBadge';
import { Avatar } from './Avatar';
import { StageRecords } from './StageRecords';

type Action = 'start'|'pause'|'resume'|'complete'|'skip';
type Props = {
  readOnly:boolean;
  stage:ProjectStageResponse; stages:ProjectStageResponse[]; users:UsersMap; currentUserId?:string;
  busy:boolean; projectId:string; onOpen:(s:ProjectStageResponse)=>void; onEdit:()=>void;
  onAssign:(id:string|null)=>Promise<boolean>;
  onDelete:()=>void; onAction:(action:Action)=>Promise<void>; onSetAssignees:(ids:string[])=>Promise<void>;
};

function StageSchedule({stage}:{stage:ProjectStageResponse}) {
  const planned = stageWorkdays(stage);
  const started = parseDate(stage.started_at);
  const end = actualEnd(stage);
  const actual = started && end ? countWorkdays(started,end) : null;
  return <SectionCard title="Сроки" icon={CalendarDays}>
    <div className="st-body st-schedule">
      <dl>
        <dt>Плановое начало</dt><dd>{formatDate(stage.planned_start)}</dd>
        <dt>Плановое окончание</dt><dd>{formatDate(stage.planned_end)}</dd>
        {started && <><dt>Начало работ</dt><dd>{formatDate(stage.started_at)}</dd></>}
        {stage.completed_at && <><dt>Завершение</dt><dd>{formatDate(stage.completed_at)}</dd></>}
      </dl>
      {planned != null && <div>План · {planned} раб. дн. / {planned*8} ч</div>}
      {actual != null && <div>Факт · {actual} раб. дн.</div>}
    </div>
  </SectionCard>;
}

export function StageDetail({readOnly, stage, stages, users, currentUserId, busy, projectId, onOpen,
  onAssign, onEdit, onDelete, onAction, onSetAssignees}:Props) {
  const [open,setOpen] = useState(false);
  const [saving,setSaving] = useState(false);
  const [pending,setPending] = useState<Action|null>(null);
  const index = stages.findIndex(s => s.id === stage.id);
  const ids = stage.assignee_ids ?? [];
  const active = stage.status === 'active';
  const actions:Action[] = active ? ['complete','pause'] : stage.status === 'planned' ? ['start','skip'] :
    stage.status === 'on_hold' ? ['resume','skip'] : [];
  const variants = {
    start:['Начать этап',PlayCircle], complete:['Завершить этап',CheckCircle2],
    pause:['Приостановить',PauseCircle], resume:['Возобновить',PlayCircle], skip:['Пропустить',SkipForward],
  } as const;

  async function run(action:Action) {
    if (busy) return;
    if ((action === 'skip' || action === 'complete') && pending !== action) {
      setPending(action);
      return;
    }
    try { await onAction(action); setPending(null); } catch { /* The model displays the API error. */ }
  }

  function person(id:string) {
    const user = users[id];
    return <div key={id} className="st-person">
      <Avatar name={user?.full_name} src={user?.avatar_url} size="sm"/>
      <div><strong>{user?.full_name || 'Сотрудник недоступен'}</strong>
        {user?.email && user.email !== user.full_name && <small><CopyField value={user.email}/></small>}</div>
    </div>;
  }

  return <div className="st-layout stage-detail">
    <div className="st-stack">
      <header className="stage-banner" data-status={effectiveStatus(stage)}>
        <div className="st-between">
          <div className="stage-stepper">
            <button disabled={!index || busy} title={stages[index-1]?.name} aria-label="Предыдущий этап" onClick={()=>onOpen(stages[index-1])}><ArrowLeft size={16}/></button>
            <Menu.Root>
              <Menu.Trigger disabled={busy} aria-label="Перейти к другому этапу">Этап {stage.execution_order}<ChevronDown size={16}/></Menu.Trigger>
              <Menu.Portal>
                <Menu.Content className="st-view-menu stage-picker" sideOffset={7} collisionPadding={12}>
                  {stages.map(s=><Menu.Item key={s.id} data-active={s.id===stage.id} onSelect={()=>onOpen(s)}>
                    <b>{s.execution_order}</b><span>{s.name}<small>{STATUS[s.status].label}</small></span>
                  </Menu.Item>)}
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
            <button disabled={!stages[index+1] || busy} title={stages[index+1]?.name} aria-label="Следующий этап" onClick={()=>onOpen(stages[index+1])}><ArrowRight size={16}/></button>
          </div>
          {!readOnly && <div className="st-buttons">
            <ActionButton variant="edit" onClick={onEdit} disabled={busy}><Pencil size={16}/>Редактировать</ActionButton>
            <button className="st-secondary st-danger" title="Удалить этап" aria-label="Удалить этап" disabled={busy} onClick={onDelete}><Trash2 size={17}/></button>
          </div>}
        </div>
        <div className="stage-heading"><h1>{stage.name}</h1>
        <div className="st-badges">
          <StatusBadge status={stage.status}/>
          {effectiveStatus(stage)==='overdue' && <StatusBadge status="overdue"/>}
        </div></div>
      {!readOnly && !!actions.length && <div className="st-controls" data-confirm={!!pending}>
        {pending ? <>
          <strong role="alert">{pending === 'skip' ? 'Пропустить этап?' : 'Все критерии выполнены? Завершить этап?'}</strong>
          <button className="st-secondary" disabled={busy} onClick={() => setPending(null)}>Отмена</button>
          <ActionButton variant="save" disabled={busy} onClick={() => run(pending)}>{busy ? 'Сохранение…' : 'Подтвердить'}</ActionButton>
        </> : actions.map((key,i) => {
          const [label,Icon] = variants[key];
          return i === 0 ? <ActionButton key={key} variant="save" disabled={busy} onClick={() => run(key)}><Icon size={17}/>{label}</ActionButton> :
            <button key={key} className="st-secondary" disabled={busy} onClick={() => run(key)}><Icon size={17}/>{label}</button>;
        })}
      </div>}
      <button className="stage-team-link st-secondary" onClick={()=>document.getElementById("stage-team")?.scrollIntoView({block:"start"})}>{readOnly ? 'Сроки ↓' : 'Команда и сроки ↓'}</button>
      </header>
      <SectionCard title="Ожидаемый результат" icon={FileText}>
        <div className="st-body">
          {stage.description ? <p className="whitespace-pre-wrap">{stage.description}</p> :
            readOnly ? <small>Описание пока не добавлено.</small> : <button className="st-reset" onClick={onEdit} disabled={busy}>Добавить описание</button>}
          {stage.completion_criteria?.length ? <div className="st-acceptance">
            <h3><ListChecks size={17}/>Критерии приёмки · {stage.completion_criteria.length}</h3>
            <ol className="st-criteria">{stage.completion_criteria.map((criterion,i) =>
              <li key={i}><span className="st-index">{i+1}</span>{criterion}</li>)}</ol>
          </div> : !readOnly && <button className="st-reset st-add-criteria" onClick={onEdit} disabled={busy}>
            <ListChecks size={16}/>Добавить критерии приёмки</button>}
        </div>
      </SectionCard>
      <StageRecords key={stage.id} projectId={projectId} stageId={stage.id}/>
    </div>
    <aside id="stage-team" className="st-stack">

      {!readOnly && <SectionCard title="Команда" icon={Users} action={
        <button className="st-secondary" onClick={() => setOpen(true)} title="Управление исполнителями" aria-label="Управление исполнителями"><UserPlus size={17}/>Состав</button>}>
        <div className="st-body st-team">
          <small>Ответственный</small>
          <ResponsibleField key={stage.responsible_id ?? 'none'} users={users} value={stage.responsible_id ?? ''}
            busy={busy} onSave={onAssign}/>
          <small>Исполнители · {ids.length}</small>
          {ids.length ? ids.map(person) : <button className="st-reset" onClick={() => setOpen(true)}>Добавить исполнителей</button>}
        </div>
      </SectionCard>}
      <StageSchedule stage={stage}/>
      <SectionCard title="Сведения" icon={Milestone}>
        <div className="st-body"><small className="block">Обновлён {formatDateTime(stage.updated_at)}</small><small>Создан {formatDateTime(stage.created_at)}</small>
          <details className="mt-2 text-sm"><summary className="cursor-pointer">Идентификатор этапа</summary>{stage.id}</details>
        </div>
      </SectionCard>
    </aside>
    <AssigneesModal open={open} users={users} selectedIds={ids} currentUserId={currentUserId} saving={saving}
      onClose={() => setOpen(false)} onSave={async next => {
        setSaving(true);
        try { await onSetAssignees(next); } finally { setSaving(false); }
      }}/>
  </div>;
}
