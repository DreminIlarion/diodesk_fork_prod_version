import { TicketInsights } from '@/entities/ticket/ui/TicketInsights';
import { ActionButton, ActionLink } from '@/shared/ui/ActionButton';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Building2, Pencil, Trash2, Loader2, CalendarDays, Plus, FolderPlus, History } from 'lucide-react';
import { useCounterpartyDetailModel } from './model/useCounterpartyDetailModel';
import { CounterpartyTabs } from './ui/CounterpartyTabs';
import { CounterpartySidebar } from './ui/CounterpartySidebar';
import { DeleteModal } from './ui/DeleteModal';
import { EditCounterpartyModal } from './ui/EditCounterpartyModal';

import '@/shared/ui/detailPage.css';
import './ui/counterpartyDetail.css';

// ─── Основная страница ────────────────────────────────────────────────────────
export default function CounterpartyDetailPage() {
  const { pathname } = useLocation();
  return <CounterpartyDetail key={pathname} />;
}

function CounterpartyDetail() {
  const {fromProduct, fromTicketForm, fromTicket, fromSearch} = useLocation().state ?? {};
  const backLabel = fromProduct ? 'Назад к продукту' : fromTicketForm ? 'Назад к созданию заявки' : fromSearch ? 'Назад · '+fromSearch : 'Назад к заявке';
  const model = useCounterpartyDetailModel();
  const {
    loading, counterparty, navigate, setShowEditModal, setShowDeleteModal, tabs,
    setActiveTab, activeTab, showDeleteModal, deleting, handleDelete, showEditModal,
    setCounterparty, saving
  } = model;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-[var(--accent)] animate-spin" />
      </div>
    );
  }

  if (!counterparty) {
    return (
      <div className="bg-[var(--hover-2)] border border-[var(--border-color)] rounded-2xl p-16 text-center">
        <Building2 className="w-20 h-20 text-[var(--text-primary)]/15 mx-auto mb-5" />

        <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-3">
          Контрагент не найден
        </h2>

        <button
          onClick={() =>
            navigate('/counterparties')
          }
          className="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-white text-base font-medium transition-colors"
        >
          Вернуться к списку
        </button>
      </div>
    );
  }

  return (
    <div className="pd-page cp-detail">
      <div className="pd-content" style={activeTab==='info'?undefined:{gridTemplateColumns:'minmax(0,1fr)'}}>
        <div className="pd-main">
          <header className="pd-header">
            {fromProduct || fromTicketForm || fromTicket || fromSearch ? <button className="pd-back" onClick={() => navigate(-1)} aria-label={backLabel} title={backLabel}>
              <ArrowLeft size={22}/>
            </button> : <Link className="pd-back" to="/counterparties" aria-label="К контрагентам" title="К контрагентам">
              <ArrowLeft size={22} />
            </Link>}
            <div className="pd-head">
              <div className="pd-title">
                <strong>{counterparty.parent_id ? 'Подразделение' : 'Контрагент'}</strong>
                <div className="pd-status" data-state={counterparty.is_active ? 'active' : 'inactive'}>
                  <span>{counterparty.is_active ? 'Активен' : 'Неактивен'}</span>
                </div>
              </div>
              <div className="pd-actions">
                <ActionButton disabled={saving} variant="edit" onClick={() => setShowEditModal(true)} aria-label="Редактировать контрагента" title="Редактировать">
                  <Pencil size={16} /><span>Редактировать</span>
                </ActionButton>
                <button disabled={saving} onClick={() => setShowDeleteModal(true)} aria-label="Удалить контрагента" title="Удалить">
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
            <h1>{counterparty.name}</h1>
            {counterparty.legal_name && counterparty.legal_name !== counterparty.name && (
              <p className="cp-legal">{counterparty.legal_name}</p>
            )}
            <div className="pd-created">
              <CalendarDays size={18} />Создан {model.fmtDate(counterparty.created_at)}
            </div>
            {counterparty.parent_id && (
              <Link className="cp-parent" to={`/counterparties/${counterparty.parent_id}`}>
                <Building2 size={17} />Головной контрагент
              </Link>
            )}
          </header>
          <nav className="pd-shortcuts" aria-label="Действия контрагента">
            <button aria-pressed={activeTab === 'history'} onClick={() => setActiveTab('history')}>
              <History size={17} />История
            </button>
            <ActionLink state={{ projectOrigin: 'counterparty' }} to={`/projects/new?counterparty_id=${counterparty.id}`}>
              <FolderPlus size={17} />Создать проект
            </ActionLink>
            <ActionLink className="pd-create" state={{ ticketOrigin: true }} to={`/tickets/new?counterparty_id=${counterparty.id}`}>
              <Plus size={17} />Создать заявку
            </ActionLink>
          </nav>

          <nav className="pd-tabs" aria-label="Разделы контрагента">
            {tabs.filter(tab => !tab.hidden && tab.id !== 'history').sort((a,b)=>{
                const order=['info','tickets','projects','products','contracts','contact','customers','branches'];
                return order.indexOf(a.id)-order.indexOf(b.id);
              }).map(tab => (
              <button key={tab.id} aria-pressed={activeTab === tab.id} onClick={() => setActiveTab(tab.id)}>
                <tab.icon size={17} />
                {tab.label}
                {!!tab.count && <span>{tab.count}</span>}
              </button>
            ))}
          </nav>
          {activeTab==='tickets'&&<details className="cp-insights">
            <summary>Аналитика заявок</summary>
            <TicketInsights tickets={model.tickets} title="Аналитика контрагента"/>
          </details>}
          <CounterpartyTabs model={{ ...model, counterparty }} />
        </div>
        {activeTab==='info' && <CounterpartySidebar model={{ ...model, counterparty }} />}
      </div>

      {/* Модалки */}

      {showDeleteModal && (
        <DeleteModal
          title="Удалить контрагента?"
          name={counterparty.name}
          loading={deleting}
          onConfirm={handleDelete}
          onClose={() =>
            setShowDeleteModal(false)
          }
        />
      )}

      {showEditModal && (
        <EditCounterpartyModal
          counterparty={counterparty}
          onSave={updated => {
            setCounterparty(updated);
            setShowEditModal(false);
          }}
          onClose={() =>
            setShowEditModal(false)
          }
        />
      )}
    </div>
  );
}
