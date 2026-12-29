import { CustomerTickets } from './ui/CustomerTickets';
import { isCustomerParticipant } from '@/entities/ticket/customer';
import {ProjectPulse} from './ui/ProjectPulse';
import './day.css';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { canViewTasks } from '@/entities/session/model/taskAccess';
import { ticketDirectory } from '@/entities/api/directories';
import { WorkQueue } from './ui/WorkQueue';
import { ActionLink } from '@/shared/ui/ActionButton';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { homeQueue } from './model/homeQueue';
import { PersonalDeadlines } from './ui/PersonalDeadlines';
import { Changes } from './ui/Changes';
import './home.css';

export default function DashboardPage() {
  const user = useAuthStore(s=>s.user);
  const uid = user?.id || user?.user_id || '';
  const staff = canViewTasks(user);
  const support = staff && (user?.roles ?? [user?.role]).some(r=>r==='admin'||r==='support_agent'||r==='support_manager');

  const feed = useQuery({...ticketDirectory,enabled:!!uid,refetchInterval:60000});
  const tickets = feed.data?.items ?? [];
  const personal = staff ? tickets : tickets.filter(t=>isCustomerParticipant(t,uid));
  const {active} = homeQueue(personal,staff,uid);
  const date = new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
  return <div className="desk-section hd" data-staff={staff}>
    <SectionHeader title={staff?'Рабочий день':'Обзор обращений'} subtitle={date}>
      <ActionLink to="/tickets/new" state={{ticketOrigin:true}}><Plus size={17}/>Создать заявку</ActionLink>
    </SectionHeader>
    {feed.isError ? <button className="hd-panel" onClick={()=>void feed.refetch()}>Не удалось загрузить обращения. Повторить</button> :
      feed.isPending ? <p role="status">Загружаем обращения…</p> : <>
      <div className="hd-grid">
        <div className="hd-column">
          {staff ? <WorkQueue tickets={active} uid={uid} staff support={support}/> :
            <CustomerTickets active={active} tickets={personal} uid={uid}/>}
          <Changes key={uid} uid={uid} staff={staff} tickets={feed.data.items}/>
        </div>
        <aside>
          {staff && <PersonalDeadlines uid={uid}/>}
          <ProjectPulse tickets={active} uid={uid} staff={staff}/>
        </aside>
      </div>
    </>}
  </div>;
}
