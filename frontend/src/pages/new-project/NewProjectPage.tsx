import { displayText, singleLine } from '@/shared/lib/displayText';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus, RotateCcw } from 'lucide-react';
import { projectsApi } from '@/entities/api/client';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import { ActionButton } from '@/shared/ui/ActionButton';
import { ProjectCounterparty } from './ProjectCounterparty';
import { useProjectKey } from './useProjectKey';
import { ProjectOwner } from './ProjectOwner';
import './new-project.css';

export default function NewProjectPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const initialId = params.get('counterparty_id') || '';
  const { user } = useAuthStore();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [counterpartyId, setCounterpartyId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState('');
  const [createdId, setCreatedId] = useState('');
  const creatorId = user?.id || user?.user_id;
  const ownerId = selectedOwner || creatorId;
  const code = useProjectKey(name.trim());
  const ready = !submitting && !!ownerId && (!!createdId || (!!name.trim() && code.ready && !!counterpartyId));

  if (!user?.roles?.some(r => ['support_agent', 'support_manager', 'admin'].includes(r))) {
    return <Navigate to="/projects" replace/>;
  }

  function goBack() {
    if (state?.projectOrigin === 'counterparty' || state?.projectOrigin === 'projects') {
      navigate(-1);
    } else {
      navigate(initialId ? '/counterparties/' + encodeURIComponent(initialId) : '/projects', { replace: true });
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || !ownerId) return;
    setSubmitting(true);
    let id = createdId;
    try {
      if (!id) {
        const created = await projectsApi.create({
          name: name.trim(), key: code.key, description: description.trim() || undefined,
          counterparty_id: counterpartyId,
        });
        id = created.id;
        if (ownerId !== creatorId) setCreatedId(id);
      }
      if (createdId || ownerId !== creatorId) {
        const updated = await projectsApi.update(id, { owner_id: ownerId });
        if (updated.owner_id !== ownerId) throw new Error('Owner change was not confirmed');
      }
      toast({ variant: 'success', title: 'Проект создан', description: name.trim() });
      goBack();
    } catch (error: any) {
      if (!id) {
        toast({ title: 'Не удалось создать проект', variant: 'destructive',
          description: error.response?.status === 409 ? 'Этот ключ уже занят. Выберите другой.'
            : error.response?.data?.error?.public_message || 'Проверьте данные и повторите попытку.' });
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="desk-section np-page">
      <header className="section-heading">
        <div className="section-heading-title">
          <button data-control aria-label={initialId ? 'К контрагенту' : 'К проектам'} disabled={submitting} onClick={goBack}>
            <ArrowLeft size={19}/>
          </button>
          <h1>{createdId ? 'Назначение владельца' : 'Новый проект'}</h1>
        </div>
      </header>
      <form className="np-form" onSubmit={submit}>
        <section className="desk-surface" inert={submitting || !!createdId}>
          <h2>О проекте</h2>
          <div className="np-main">
            <label>Название <em>*</em>
              <input value={name} onChange={event => setName(singleLine(event.target.value))} required
                placeholder="Например, Личный кабинет клиента"/>
            </label>
            <div className="np-key">
              <label>Ключ проекта <em>*</em>
                <input required value={code.key} maxLength={10} placeholder="LK" aria-describedby="key-hint"
                  aria-invalid={!!code.error} onChange={event => code.setManual(event.target.value.toUpperCase())}/>
              </label>
              <small id="key-hint" aria-live="polite" data-invalid={!!code.error}>{code.hint}</small>
              {code.suggestions.map(value => <button type="button" key={value} onClick={() => code.setManual(value)}>{value}</button>)}
              {code.manual && name.trim().length >= 3 &&
                <button type="button" onClick={() => code.setManual(null)}><RotateCcw size={14}/>Подобрать по названию</button>}
            </div>
          </div>
          <label>Описание
            <textarea rows={6} value={description} onChange={event => setDescription(displayText(event.target.value))}
              placeholder="Цель проекта, ожидаемый результат и важные детали"/>
          </label>
        </section>
        <section className="desk-surface">
          <div inert={submitting || !!createdId}>
            <ProjectCounterparty initialId={initialId} value={counterpartyId} onChange={setCounterpartyId}/>
          </div>
          <div inert={submitting}>
            <ProjectOwner creator={user} value={ownerId ?? ''} onChange={setSelectedOwner}/>
          </div>
          {createdId && !submitting && (
            <p role="alert" className="np-owner-error">
              Проект уже создан. Смену владельца подтвердить не удалось. Выберите владельца и повторите назначение.
            </p>
          )}
        </section>
        <div className="section-actions">
          <button type="button" disabled={submitting} onClick={goBack}>{createdId ? 'Вернуться' : 'Отмена'}</button>
          <ActionButton type="submit" disabled={!ready}>
            {submitting ? <Loader2 className="animate-spin" size={18}/> : <Plus size={18}/>}
            {createdId ? (submitting ? 'Назначаем…' : 'Назначить владельца') : submitting ? 'Создаём…' : 'Создать проект'}
          </ActionButton>
        </div>
      </form>
    </div>
  );
}
