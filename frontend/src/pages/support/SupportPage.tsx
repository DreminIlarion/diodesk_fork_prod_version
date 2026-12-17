import { ContactLink } from '@/shared/ui/CopyValue';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ticketsApi } from '@/entities/api/client';
import type { TicketListItem } from '@/entities/types';
import { useAuthStore } from '@/entities/session/model/authStore';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ArrowRight, CheckCircle2, MessagesSquare, Headphones, Folder } from 'lucide-react';
import { useSupportModel } from './model/useSupportModel';
import { SupportContent } from './ui/SupportContent';
import { SUPPORT_EMAIL } from './model/config';

import { ActionButton, ActionLink } from '@/shared/ui/ActionButton';
import './support.css';

const statuses:Record<string,string> = {
  new:'Получено', open:'Открыто', in_progress:'В работе', waiting:'Ожидает ответа',
  resolved:'Решено', closed:'Закрыто', canceled:'Отменено', cancelled:'Отменено',
  pending_approval:'На согласовании', paused:'На паузе', reopened:'Открыто повторно', rejected:'Отклонено',
};
// Component
// =============================================================================
export default function SupportPage() {
  const model = useSupportModel();
  const uid = useAuthStore(s => s.user?.id || s.user?.user_id);
  const [recent,setRecent] = useState<TicketListItem[]|null>();
  const [attempt,retry] = useState(0);
  useEffect(() => {
    if (!uid || model.createdTicket) return;
    let live = true;
    setRecent(undefined);
    ticketsApi.getAll(1,25,{query:'Поддержка DIO Desk',reporter_id:uid})
      .then(r => {if(live) setRecent(r.items.filter(t=>t.title.startsWith('[Поддержка DIO Desk]')).slice(0,6))})
      .catch(()=>{if(live) setRecent(null)});
    return ()=>{live=false};
  },[uid,model.createdTicket,attempt]);
  const {
    createdTicket, uploadWarning, resetForm
  } = model;

  // ===========================================================================
  // Render
  // ===========================================================================

  return (
    <div className="desk-section help-page">
      <SectionHeader title="Поддержка DIO Desk" subtitle="Опишите, что случилось. Команда DIO Desk ответит в разделе «Мои обращения»." />

      {/* Success */}

      {createdTicket ? (
        <div
          className="
            desk-surface rounded-2xl border border-[var(--border-color)]
            bg-[var(--bg-secondary)]
            p-8 text-center sm:p-12
          "
        >
          <div
            className="
              mx-auto mb-5 flex h-16 w-16
              items-center justify-center rounded-2xl
              bg-emerald-500/10
            "
          >
            <CheckCircle2 className="h-8 w-8 text-emerald-400" />
          </div>

          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            Обращение отправлено
          </h2>

          <p className="mx-auto mt-3 max-w-md text-base leading-7 text-[var(--text-primary)]/60">
            Ответ появится в обсуждении. Вернуться к нему можно из раздела «Мои обращения».
          </p>

          <div
            className="
              mx-auto mt-5 w-fit rounded-lg
              border border-[var(--border-color)]
              bg-[var(--hover-1)]
              px-4 py-2 text-sm font-semibold
              text-[var(--text-primary)]
            "
          >
            {createdTicket.number}
          </div>

          {uploadWarning && (
            <div className="mx-auto mt-5 max-w-lg rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3">
              <p className="text-sm leading-6 text-amber-400">
                {uploadWarning}
              </p>
            </div>
          )}

          <div className="mt-7 flex flex-wrap justify-center gap-3">

            <ActionLink to={'/tickets/'+createdTicket.number+'?tab=chat'}>Открыть обсуждение <ArrowRight size={16}/></ActionLink>
            <ActionButton type="button" onClick={resetForm}>Написать ещё</ActionButton>
          </div>
        </div>
      ) : (

        <div className="desk-work">
          <div className="work-split">
            <SupportContent model={model}/>
            <aside className="work-stack">
              <section className="work-panel help-history">
                <h2><MessagesSquare size={20}/>Мои обращения</h2>
                <p className="work-muted">Здесь можно прочитать ответ и продолжить переписку с поддержкой.</p>
                {recent===null ? <button className="work-choice" onClick={()=>retry(i=>i+1)}>Повторить загрузку</button>
                  : !recent ? 'Загрузка…' : !recent.length ? <div className="help-empty">Здесь появится ваше первое обращение</div>
                  : recent.map(t=><Link className="work-link" key={t.id} to={'/tickets/'+t.number+'?tab=chat'}>
                    <span><small>{statuses[t.status] ?? 'Обращение'} · {new Date(t.created_at).toLocaleDateString('ru-RU')}</small>
                    {t.title.replace('[Поддержка DIO Desk] ','')}</span><ArrowRight size={16}/></Link>)}
              </section>
              <section className="work-panel help-other">
                <h2><Headphones size={19}/>Удобнее по почте?</h2>
                <ContactLink href={'mailto:'+SUPPORT_EMAIL}>{SUPPORT_EMAIL}</ContactLink>
              </section>
              <Link to="/tickets/new" state={{ticketOrigin:true}} className="help-project"><Folder size={18}/>Создать заявку по проекту <ArrowRight size={16}/></Link>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
