import './stageDetail.css';
import { dateText } from '@/widgets/task-gantt/stageHours';
import { ResponsibleField } from './ResponsibleField';
import { useState } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { STATUS } from '../model/config';
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ListChecks, PauseCircle,
  Pencil, PlayCircle, SkipForward, Trash2, UserPlus } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { ProjectStageResponse } from '@/entities/types';
import type { UsersMap } from '../model/types';
import { effectiveStatus, formatDate, stageWorkdays } from '../lib/helpers';

import { AssigneesModal } from './AssigneesModal';
import { StatusBadge } from './StatusBadge';

import { StageRecords } from './StageRecords';

type Action = 'plan'|'start'|'pause'|'resume'|'complete'|'skip';
type Props = {
  readOnly:boolean;
  stage:ProjectStageResponse; stages:ProjectStageResponse[]; users:UsersMap; currentUserId?:string;
  busy:boolean; projectId:string; onOpen:(s:ProjectStageResponse)=>void; onEdit:()=>void;
  onAssign:(id:string|null)=>Promise<boolean>;
  onDelete:()=>void; onAction:(action:Action)=>Promise<void>; onSetAssignees:(ids:string[])=>Promise<void>;
};

export function StageDetail({readOnly, stage, stages, users, currentUserId, busy, projectId, onOpen,
  onAssign, onEdit, onDelete, onAction, onSetAssignees}:Props) {
  const [open,setOpen] = useState(false);
  const [saving,setSaving] = useState(false);
  const [pending,setPending] = useState<Action|null>(null);
  const index = stages.findIndex(s => s.id === stage.id);
  const ids = stage.assignee_ids ?? [];
  const targets = {planned:'plan',active:stage.status==='on_hold'?'resume':'start',on_hold:'pause',completed:'complete',skipped:'skip'} as const;
  const actions = (Object.keys(targets) as (keyof typeof targets)[]).filter(k=>k!==stage.status);
  const variants = {
    plan:['Вернуть в план',CalendarDays], start:['В работу',PlayCircle], complete:['Завершить этап',CheckCircle2],
    pause:['Приостановить',PauseCircle], resume:['Возобновить',PlayCircle], skip:['Пропустить',SkipForward],
  } as const;

  async function run(action:Action) {
    if (busy) return;
    if ((action === 'plan' || action === 'skip' || action === 'complete') && pending !== action) {
      setPending(action);
      return;
    }
    try { await onAction(action); setPending(null); } catch { /* The model displays the API error. */ }
  }

  const days=stageWorkdays(stage);
  const hasScope=stage.description || stage.completion_criteria?.length;
  return <div className="sd-workspace">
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
        <div className="sd-heading"><div className="stage-heading"><h1>{stage.name}</h1>
        <div className="st-badges">
          <StatusBadge status={stage.status}/>
          {effectiveStatus(stage)==='overdue' && <StatusBadge status="overdue"/>}
        </div></div>
      {!readOnly && !!actions.length && <div className="st-controls" data-confirm={!!pending}>
        {pending ? <>
          <strong role="alert">{pending === 'plan' ? 'Вернуть в план и очистить фактические даты этапа?' : pending === 'skip' ? 'Пропустить этап?' : 'Все критерии выполнены? Завершить этап?'}</strong>
          <button className="st-secondary" disabled={busy} onClick={() => setPending(null)}>Отмена</button>
          <ActionButton variant="save" disabled={busy} onClick={() => run(pending)}>{busy ? 'Сохранение…' : 'Подтвердить'}</ActionButton>
        </> : <Menu.Root>
          <Menu.Trigger className="st-secondary" disabled={busy}>Изменить статус <ChevronDown size={16}/></Menu.Trigger>
          <Menu.Portal><Menu.Content className="st-view-menu" sideOffset={6}>
            {actions.map(status=>{
              const key=targets[status];
              const Icon=variants[key][1];
              return <Menu.Item key={key} onSelect={()=>void run(key)}><Icon size={16}/>{STATUS[status].label}</Menu.Item>;
            })}
          </Menu.Content></Menu.Portal>
        </Menu.Root>}
      </div>}
        </div>
      </header>
      <section className="sd-summary" aria-label="План и команда этапа">
        <div><small>Плановые сроки</small>
          <strong>{stage.planned_start && stage.planned_end ? dateText(stage.planned_start)+' – '+dateText(stage.planned_end) : stage.planned_start?'С '+dateText(stage.planned_start):stage.planned_end?'До '+dateText(stage.planned_end):'Не заданы'}</strong>
          {days!=null && <span>{days} раб. дн. · {days*8} ч</span>}
        </div>
        <div><small>Фактические сроки</small>
          <strong>{stage.started_at?formatDate(stage.started_at):'Нет даты начала'}{stage.completed_at?' — '+formatDate(stage.completed_at):''}</strong>
          {stage.started_at&&!stage.completed_at&&<span>{stage.status==='skipped'?'Этап пропущен':'Ещё не завершён'}</span>}
        </div>
        {readOnly && stage.responsible_id && users[stage.responsible_id]?.full_name &&
          <div><small>Ответственный</small><strong>{users[stage.responsible_id].full_name}</strong></div>}
        {!readOnly && <>
          <div><small>Ответственный</small>
            <ResponsibleField key={stage.id+(stage.responsible_id??'')} users={users} value={stage.responsible_id??''} busy={busy} onSave={onAssign}/>
          </div>
          <div><small>Исполнители · {ids.length}</small>
            <button type="button" className="st-secondary" onClick={()=>setOpen(true)} disabled={busy}><UserPlus size={16}/>{ids.length?'Изменить состав':'Добавить'}</button>
            {!!ids.length&&<details><summary>Посмотреть всех</summary>
              {ids.map(id=><p key={id}>{users[id]?.full_name||'Сотрудник недоступен'}</p>)}
            </details>}
          </div>
        </>}
      </section>
      {hasScope ? <details open={readOnly || undefined} className="sd-criteria" key={stage.id}>
        <summary>Описание и критерии приёмки{stage.completion_criteria?.length?' · '+stage.completion_criteria.length:''}</summary>
        {stage.description&&<p className="whitespace-pre-wrap">{stage.description}</p>}
        {!!stage.completion_criteria?.length&&<ol>{stage.completion_criteria.map((c,i)=><li key={i}>{c}</li>)}</ol>}
      </details> : !readOnly && <button className="sd-add" onClick={onEdit} disabled={busy}><ListChecks size={17}/>Добавить описание и критерии приёмки</button>}
      <StageRecords stages={[stage]} users={users} key={stage.id} projectId={projectId} stageId={stage.id}/>
    <AssigneesModal open={open} users={users} selectedIds={ids} currentUserId={currentUserId} saving={saving}
      onClose={() => setOpen(false)} onSave={async next => {
        setSaving(true);
        try { await onSetAssignees(next); } finally { setSaving(false); }
      }}/>
  </div>;
}
