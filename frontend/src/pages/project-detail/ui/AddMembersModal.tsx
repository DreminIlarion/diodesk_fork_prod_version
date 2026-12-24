import { directories } from '@/entities/api/directories';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, Loader2, Search, X } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { projectsApi } from '@/entities/api/client';
import type { SimpleUser } from '@/entities/types';
import type { useProjectDetailModel } from '../model/useProjectDetailModel';
import type { RoleValue } from '../model/types';
import { getUserName, isUserActive } from '../lib/helpers';
import './members.css';

type Person = SimpleUser & {roles?: string[]};
function isClient(person: Person) {
  return (person.roles ?? [person.role]).some(r => r === 'customer' || r === 'customer_admin');
}

export function AddMembersModal({model}: {model: ReturnType<typeof useProjectDetailModel>}) {
  const {members, project, assignableRoles, setShowAddModal, loadMembers, toast} = model;
  const canInvite = useAuthStore(s => s.user?.roles?.some(role =>
    ['admin','support_agent','support_manager','developer','account_manager','finance'].includes(role)));
  const [people, setPeople] = useState<Person[]>([]);
  const [phase, setPhase] = useState<'loading'|'ready'|'error'>('loading');
  const [attempt, retry] = useState(0);
  const [query, search] = useState('');
  const [selected, select] = useState<Map<string, RoleValue[]>>(new Map());
  const [errors, setErrors] = useState(new Map<string,string>());
  const list = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setPhase('loading');
    directories.users().then(({items}) => {
      if (!active) return;
      setPeople(items.filter(isUserActive));
      setPhase('ready');
    }).catch(() => { if (active) setPhase('error'); });
    return () => {active = false;};
  }, [attempt]);

  if (!project) return null;
  const existing = new Set(members.map(m => m.user_id));
  function options(person: Person) {
    const roles = person.roles ?? [person.role];
    if (roles.some(r => ['admin','support_agent','support_manager','executor'].includes(r))) return assignableRoles;
    return assignableRoles.filter(({value}) => isClient(person)
      ? ['customer','customer_manager','viewer'].includes(value)
      : ['manager','contributor'].includes(value));
  }
  const eligible = people.filter(p => !existing.has(p.id) && p.id !== project.owner_id &&
    (!isClient(p) || (p.counterparty_id && p.counterparty_id === project.counterparty_id)) && options(p).length);
  const chosen = Array.from(selected.keys()).reverse()
    .map(id => eligible.find(person => person.id === id)).filter((p): p is Person => !!p);
  const results = eligible.filter(p => !selected.has(p.id) &&
    [p.full_name,p.username,p.email].some(v => v?.toLowerCase().includes(query.trim().toLowerCase())));

  function change(id:string, roles?:RoleValue[]) {
    const next = new Map(selected);
    if (errors.has(id)) setErrors(prev => { const clean = new Map(prev); clean.delete(id); return clean; });
    if (roles) next.set(id,roles);
    else next.delete(id);
    select(next);
    if (!selected.has(id)) list.current?.scrollTo({top:0});
  }

  async function submit(projectId:string) {
    if (saving || !chosen.length) return;
    setSaving(true);
    const failed = new Map<string,string>();
    const remaining = new Map<string,RoleValue[]>();
    for (const person of chosen) {
      const roles = selected.get(person.id)!;
      try {
        await projectsApi.addMember(projectId, person.id, roles);
      } catch (e: unknown) {
        const status = (e as {response?: {status?:number}}).response?.status;
        if (status === 409 && /already a member/i.test((e as {response?: {data?: {detail?:string}}}).response?.data?.detail ?? '')) continue;
        failed.set(person.id, status === 403 ? 'Недостаточно прав для этой роли' : 'Не удалось добавить. Повторите попытку.');
        remaining.set(person.id,roles);
      }
    }
    await loadMembers();
    select(remaining);
    setErrors(failed);
    list.current?.scrollTo({top:0});
    setSaving(false);
    if (!failed.size) {
      toast({title:'Список участников обновлён', variant:'success'});
      setShowAddModal(false);
    }
  }

  return <Dialog.Root open onOpenChange={open => {if (!saving) setShowAddModal(open);}}>
    <Dialog.Portal>
      <Dialog.Overlay className="pm-shade"/>
      <Dialog.Content className="pm-dialog">
        <header>
          <div><Dialog.Title>Добавить участников</Dialog.Title>
            <Dialog.Description>{project.name} · Можно выбрать сотрудников поддержки и разработки, а также клиентов этого контрагента.</Dialog.Description></div>
          <Dialog.Close disabled={saving} aria-label="Закрыть"><X size={20}/></Dialog.Close>
        </header>
        {!!eligible.length && <label className="pm-query"><Search size={18}/><input type="search" value={query} disabled={saving}
          onChange={e => search(e.target.value)} placeholder="ФИО, логин или почта" aria-label="Найти пользователя"/></label>}
        <div className="pm-list" ref={list}>
          {!!errors.size && <p role="alert">Не удалось добавить {errors.size} чел. Остальных повторно выбирать не нужно.</p>}
          {chosen.map(person => {
            const roles = selected.get(person.id)!;
            return <div key={person.id} className="pm-picked">
              <div><strong>{getUserName(person)}</strong>
                <button disabled={saving} aria-label={'Убрать ' + getUserName(person)} onClick={() => change(person.id)}><X size={16}/></button>
              </div>
              <small>Роли в проекте</small>
              <div role="group" aria-label={'Роли для ' + getUserName(person)}>
                {options(person).map(({value,label}) => <button key={value} disabled={saving}
                  aria-pressed={roles.includes(value)} onClick={() => change(person.id,
                    roles.includes(value) ? roles.filter(r => r !== value) : [...roles,value])}>
                  {roles.includes(value) && <Check size={14}/>}{label}
                </button>)}
              </div>
              {!roles.length && <small>Выберите хотя бы одну роль</small>}
              {errors.has(person.id) && <p role="alert">{errors.get(person.id)}</p>}
            </div>;
          })}
          {phase === 'loading' ? <p role="status">Загружаем пользователей…</p> :
            phase === 'error' ? <button onClick={() => retry(attempt+1)}>Не удалось загрузить список. Повторить</button> :
            !results.length ? <p>{query ? 'Новых пользователей по этому запросу нет' : chosen.length ? 'Все доступные пользователи выбраны' : 'Все доступные сотрудники и клиенты этого контрагента уже добавлены.'}</p> :
            results.map(person => <button key={person.id} className="pm-person" disabled={saving} onClick={() => {
              const roles = options(person);
              const preferred = isClient(person) ? 'customer' : 'contributor';
              change(person.id, [roles.find(r => r.value === preferred)?.value ?? roles[0].value]);
              search('');
            }}>
              <span><strong>{getUserName(person)}</strong><small>{person.email}</small></span>
              <small>{isClient(person) ? 'Клиент' : 'Сотрудник'}</small>
            </button>)}
        </div>
        {canInvite && !saving && !chosen.length && <div className="pm-invite">
          <Link to="/invitations" state={{counterpartyId:project.counterparty_id, fromProject:project.name}}>
            Пригласить по почте
          </Link>
          <small>Для новых пользователей. После регистрации добавьте участника в проект здесь.</small>
        </div>}
        {(eligible.length > 0 || phase !== 'ready') && <footer>
          <small>{saving ? 'Обновляем список…' : 'Выбранным пользователям доступ откроется сразу'}</small>
          <ActionButton variant="save" onClick={() => submit(project.id)}
            disabled={saving || !chosen.length || chosen.some(p => !selected.get(p.id)?.length)}>
            {saving && <Loader2 className="animate-spin" size={16}/>}Добавить{chosen.length ? ' · ' + chosen.length : ''}
          </ActionButton>
        </footer>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
