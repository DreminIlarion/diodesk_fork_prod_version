import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Mail, Check, Loader2, Ticket, MessageSquare, UserPlus, RefreshCw } from 'lucide-react';
import { preferenceApi, type Delivery, type DeliveryRules, type EventKind } from '@/entities/api/notifications';
import { companyDirectory } from '@/entities/api/directories';
import { useAuthStore } from '@/entities/session/model/authStore';
import { ActionButton } from '@/shared/ui/ActionButton';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
import './settings.css';

const events: [EventKind,string,typeof Bell][] = [
  ['ticket_created','Новая заявка',Ticket],
  ['ticket_assigned','Смена исполнителя',UserPlus],
  ['ticket_status_changed','Изменение статуса',RefreshCw],
  ['comment_added','Сообщение в чате',MessageSquare],
];
const taskEvents: typeof events = [
  ['task_assigned','Вас назначили исполнителем',UserPlus],
  ['task_review_requested','Вам передали задачу на проверку',Bell],
  ['task_approved','Вашу задачу приняли',Check],
  ['task_returned','Задачу вернули на доработку',RefreshCw],
  ['task_testing','Задачу передали на тестирование',RefreshCw],
];
const channels: [Delivery,string,typeof Bell][] = [['in_app','В системе',Bell],['email','На почту',Mail]];

export function NotificationSettings({scope,setScope}:{scope:string;setScope:(value:string)=>void}) {
  const user = useAuthStore(s=>s.user);
  const support = (user?.roles ?? [user?.role]).some(role=>['admin','support_agent','support_manager'].includes(role ?? ''));

  const companies = useQuery({...companyDirectory,enabled:support});
  const [draft,edit] = useState<DeliveryRules>();
  const client = useQueryClient();
  const key = ['delivery-rules',user?.id ?? user?.user_id,scope];
  const prefs = useQuery({queryKey:key,queryFn:({signal})=>preferenceApi.read(scope,signal)});
  const save = useMutation({
    mutationFn:(rules:DeliveryRules|null)=>rules ? preferenceApi.save(scope,rules) : preferenceApi.reset(scope),
    onSuccess:data=>{
      client.setQueryData(key,data);
      if (!scope) void client.invalidateQueries({queryKey:key.slice(0,2),refetchType:'none'});
      edit(undefined);
    },
  });
  const rules = draft ?? prefs.data?.channels;
  const visible = support ? [...events,...taskEvents] : events;
  const muted = !!rules && visible.every(([kind])=>!rules[kind].length);
  function changeAll(){
    if (!rules) return;
    const next = {...rules};
    for (const [kind] of visible) next[kind] = muted ? ['in_app'] : [];
    save.reset();
    edit(next);
  }
  function toggle(kind:EventKind,channel:Delivery) {
    if(!rules) return;
    save.reset();
    const current = rules[kind];
    edit({...rules,[kind]:current.includes(channel) ? current.filter(c=>c!==channel) : [...current,channel]});
  }
  return <section className="nf-settings">
    <header>
      <div>
        <h2>{support ? "Мои уведомления" : "Уведомления по моим заявкам"}</h2>
        <p> {support ? 'Выберите контрагента, чтобы настроить уведомления только для себя.' : 'Выберите, о каких изменениях сообщать вам в системе и по почте.'}</p>
      </div>
      {support && <div className="nf-company-picker"><strong>Контрагент</strong>
        <FilterDropdown searchable label="Контрагент" placeholder="Общие настройки"
        value={scope || "default"} required loading={companies.isPending}
        options={[{value:'default',label:'Все контрагенты · по умолчанию'},...(companies.data?.items ?? []).map(c=>({value:c.id,label:c.name}))]}
        onChange={id=>{
          const next = id==='default'?'':id;
          if(next===scope || save.isPending || (draft && !window.confirm('Отменить несохранённые изменения?'))) return;
          setScope(next);edit(undefined);save.reset();
        }}/></div>}
    </header>
    {support && companies.isError && <button onClick={()=>void companies.refetch()}>Повторить загрузку контрагентов</button>}
    {prefs.isPending ? <p role="status">Загружаем настройки…</p> : prefs.isError || !rules ?
      <button onClick={()=>void prefs.refetch()}>Не удалось загрузить настройки. Повторить</button> : <>
      <div className="nf-summary">
        <div>
          <strong>{scope ? companies.data?.items.find(c=>c.id===scope)?.name ?? 'Выбранный контрагент' :
            support ? 'Общие настройки' : 'Мои настройки'}</strong>
          <p>{muted ? 'Уведомления в системе и по почте отключены.' :
            scope ? (draft || !prefs.data.inherited ? 'Индивидуальные настройки' : 'Действуют общие настройки') :
            support ? 'Действуют для компаний без индивидуальных настроек.' : 'Только доступные вам заявки. Внутренние задачи не показываются.'}</p>
        </div>
        <button type="button" disabled={save.isPending} onClick={changeAll}>
          {muted ? 'Включить в системе' : scope ? 'Отключить по контрагенту' : support ? 'Отключить по умолчанию' : 'Отключить все события'}
        </button>
      </div>
      <div className="nf-rule nf-rule-head"><span>Заявки</span>
        {channels.map(([id,label,Icon])=><span key={id}><Icon size={16}/>{label}</span>)}
      </div>
      {[events, ...(support ? [taskEvents] : [])].map((group,index)=><div key={index}>
        {index===1 && <div className="nf-rule nf-rule-head"><span>Задачи</span>
          {channels.map(([id,label,Icon])=><span key={id}><Icon size={16}/>{label}</span>)}
        </div>}
        {group.map(([kind,label,Icon])=><div className="nf-rule" key={kind}>
        <span><Icon size={18}/>{label}</span>
        {channels.map(([id,title])=><button key={id} role="switch" aria-checked={rules[kind].includes(id)}
          aria-label={label+' · '+title} disabled={save.isPending} onClick={()=>toggle(kind,id)}><i/></button>)}
      </div>)}
      </div>)}

      <footer className={draft ? 'nf-dirty' : undefined}>
        {draft && <span>Изменения не сохранены</span>}
        {scope && !draft && !prefs.data.inherited && <button disabled={save.isPending} onClick={()=>save.mutate(null)}>Вернуть общие настройки</button>}
        {draft && <button disabled={save.isPending} onClick={()=>{edit(undefined);save.reset()}}>Отменить изменения</button>}
        {save.isSuccess && <span role="status">Сохранено</span>}
        {save.isError && <span role="alert">Не удалось сохранить. Попробуйте ещё раз.</span>}
        <ActionButton variant="save" disabled={!draft || save.isPending} onClick={()=>draft && save.mutate(draft)}>
          {save.isPending ? <Loader2 className="animate-spin" size={16}/> : <Check size={17}/>}Сохранить
        </ActionButton>
      </footer>
    </>}
  </section>;
}
