import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Ban, CheckCircle2, ChevronLeft, ChevronRight, Clock3, History,
  Loader2, Mail, MailPlus, RefreshCw, RotateCcw, Search, X, CalendarOff, KeyRound } from 'lucide-react';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useInvitationsModel } from './model/useInvitationsModel';
import { SendInvitationForm } from './ui/SendInvitationForm';
import { InvitationDialog } from './ui/InvitationDialog';
import { formatDate, roleLabel, statusOf } from './lib/helpers';
import './invitations.css';

const filters = {
  all: { name: 'Все приглашения', icon: Mail },
  pending: { name: 'Ожидают ответа', icon: Clock3 },
  used: { name: 'Приняты', icon: CheckCircle2 },
  expired: { name: 'Срок истёк', icon: CalendarOff },
};
const labels = { pending: 'Ожидает', used: 'Принято', expired: 'Срок истёк' };

export default function InvitationsPage() {
  const m = useInvitationsModel();
  const { state } = useLocation();
  const navigate = useNavigate();
  const filtered = m.statusFilter !== 'all' || !!m.query.trim();
  const reset = () => { m.setStatusFilter('all'); m.setQuery(''); m.setPage(1); };
  return (
    <div className="desk-section invitations">
      <SectionHeader title="Приглашения" subtitle="Управление доступом клиентов и сотрудников">
        <ActionButton onClick={() => m.openForm()}><MailPlus size={19}/>Новое приглашение</ActionButton>
      </SectionHeader>

      {typeof state?.fromProject === 'string' && <div className="iv-note">
        <button onClick={() => navigate(-1)}><ArrowLeft size={17}/>К участникам проекта «{state.fromProject}»</button>
        <span>После регистрации назначьте пользователю роль в проекте.</span>
      </div>}
      {m.notice && <div className="iv-note" role="status"><CheckCircle2 size={18}/>{m.notice}
        <button aria-label="Скрыть сообщение" onClick={() => m.setNotice('')}><X size={17}/></button>
      </div>}

      <div className="section-stats" role="group" aria-label="Статус приглашения">
        {(Object.keys(filters) as (keyof typeof filters)[]).map(key => {
          const { name, icon: Icon } = filters[key];
          return <button key={key} className="section-stat" data-status={key}
            aria-pressed={m.statusFilter === key} onClick={() => { m.setStatusFilter(key); m.setPage(1); }}>
            <span><Icon size={21}/></span>
            <strong>{!m.stats.all && (m.loading || m.historyError) ? '—' : m.stats[key]}</strong>
            <span>{name}</span>
          </button>;
        })}
      </div>

      <section className="iv-panel" aria-label="История приглашений" aria-busy={m.loading}>
        <div className="iv-tools">
          <h2><History size={20}/>История</h2>
          <div className="iv-input">
            <Search size={18}/>
            <input aria-label="Поиск приглашений" placeholder="Почта, компания, ИНН, роль"
              value={m.query} onChange={e => { m.setQuery(e.target.value); m.setPage(1); }}/>
            {m.query && <button aria-label="Очистить поиск" onClick={() => { m.setQuery(''); m.setPage(1); }}><X size={16}/></button>}
          </div>
          <button className="iv-icon" disabled={m.loading} title="Обновить список" aria-label="Обновить список"
            onClick={() => { void m.loadInvitations(); void m.loadCounterparties(); }}>
            <RefreshCw size={17} className={m.loading ? 'animate-spin' : ''}/>
          </button>
        </div>
        {m.companyError && <p className="iv-note" role="alert">Не удалось загрузить компании.
          <button onClick={m.loadCounterparties}>Повторить</button></p>}
        {m.historyError ? <div className="iv-empty" role="alert">{m.historyError}
          <button onClick={m.loadInvitations}>Повторить загрузку</button></div>
        : m.loading && !m.stats.all ? <div className="iv-empty" role="status"><Loader2 className="animate-spin"/>Загружаем приглашения…</div>
        : !m.rows.length ? <div className="iv-empty">
          <Mail size={32}/><strong>{filtered ? 'Приглашения не найдены' : 'Здесь появятся отправленные приглашения'}</strong>
          {filtered ? <button onClick={reset}>Сбросить фильтры</button> : <button onClick={() => m.openForm()}>Пригласить пользователя</button>}
        </div> : <>
          <div className="iv-grid iv-columns" aria-hidden="true">
            <span>Получатель</span><span>Роль</span><span>Статус</span><span>Отправлено</span><span>Действие</span>
          </div>
          <ul>{m.rows.map(inv => {
            const status = statusOf(inv, m.now);
            const Icon = filters[status].icon;
            const company = inv.counterparty_id ? m.companies.get(inv.counterparty_id)?.name ?? (m.companyLoading ? 'Загрузка…' : 'Компания недоступна') : 'Сотрудник';
            return <li className="iv-grid iv-row" key={inv.id}>
              <div className="iv-person">
                <span aria-hidden="true">{inv.email.slice(0, 1).toUpperCase()}</span>
                <div><strong>{inv.email}</strong><small>{company}</small></div>
              </div>
              <span className="iv-role">{roleLabel(inv)}</span>
              <div className="iv-state" data-status={status}>
                <span><Icon size={14}/>{labels[status]}</span>
                {status !== 'used' ? <small>{status === 'pending' ? 'До ' : ''}{formatDate(inv.expires_at)}</small>
                  : inv.used_at && <small>{formatDate(inv.used_at)}</small>}
              </div>
              <time className="iv-date" dateTime={inv.created_at}><span>Отправлено </span>{formatDate(inv.created_at)}</time>
              {status === 'pending' && <button className="iv-action" onClick={() => { m.setError(''); m.setRevokeTarget(inv); }}>
                <Ban size={15}/>Отозвать</button>}
              {status === 'expired' && <button className="iv-action" onClick={() => m.openForm(inv)}>
                <RotateCcw size={15}/>Пригласить снова</button>}
              {status === 'used' && m.canReset && <button className="iv-action"
                onClick={() => { m.setError(''); m.setResetTarget(inv.email); }}>
                <KeyRound size={15}/>Сброс пароля</button>}
            </li>;
          })}</ul>
          <footer className="iv-pages">
            <span aria-live="polite">Показано {m.rows.length} из {m.matched}</span>
            {m.totalPages > 1 && <div>
              <button className="iv-icon" disabled={m.page === 1} aria-label="Предыдущая страница" onClick={() => m.setPage(m.page - 1)}><ChevronLeft size={18}/></button>
              {m.page} / {m.totalPages}
              <button className="iv-icon" disabled={m.page === m.totalPages} aria-label="Следующая страница" onClick={() => m.setPage(m.page + 1)}><ChevronRight size={18}/></button>
            </div>}
          </footer>
        </>}
      </section>
      {m.formOpen && <SendInvitationForm model={m}/>}
      {m.canReset && m.resetTarget && <InvitationDialog title="Восстановление пароля"
        busy={m.requestingReset} close={() => m.setResetTarget('')}
        action={<ActionButton disabled={m.requestingReset} onClick={m.requestReset}>
          <Mail size={17}/>{m.requestingReset ? 'Отправляем…' : 'Отправить ссылку'}
        </ActionButton>}>
        <p>Пользователь уже зарегистрирован. Отправить ссылку для смены пароля на <strong>{m.resetTarget}</strong>?</p>
        {m.error && <p role="alert">{m.error}</p>}
      </InvitationDialog>}
      {m.revokeTarget && <InvitationDialog title="Отозвать приглашение?" busy={m.revoking} close={() => m.setRevokeTarget(null)}
        action={<ActionButton disabled={m.revoking} onClick={m.handleRevoke}><Ban size={17}/>{m.revoking ? 'Отзываем…' : 'Отозвать'}</ActionButton>}>
        <p>Ссылка для <strong>{m.revokeTarget.email}</strong> перестанет действовать. Для регистрации понадобится новое приглашение.</p>
        {m.error && <p role="alert">{m.error}</p>}
      </InvitationDialog>}
    </div>
  );
}
