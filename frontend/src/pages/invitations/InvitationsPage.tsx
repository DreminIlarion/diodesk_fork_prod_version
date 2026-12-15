import { useLocation, useNavigate } from 'react-router-dom';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { Mail, Send, History, Loader2, Trash2, ChevronLeft, ChevronRight, Building2,
  RefreshCcw, User } from 'lucide-react';
import { useInvitationsModel } from './model/useInvitationsModel';
import { SendInvitationForm } from './ui/SendInvitationForm';
import { getInvitationStatus, getRoleMeta } from './lib/helpers';
import { InvitationSidebar } from './ui/InvitationSidebar';

// ─── Основной компонент ──────────────────────────────────────────────────────
export default function InvitationsPage() {
  const model = useInvitationsModel();
  const {state} = useLocation();
  const navigate = useNavigate();
  const {
    activeTab, loadInvitations, totalItems, setActiveTab, counterparties,
    setStatusFilter, statusFilter, loading, filteredInvitations, formatDateTime,
    formatDate, setRevokeTarget, totalPages, page, setPage, revokeTarget, revoking,
    handleRevoke
  } = model;

  return (
    <div className="desk-section">
      <SectionHeader title="Приглашения" subtitle="Пригласите новых пользователей в систему">
        {activeTab === 'history' && <button type="button" onClick={loadInvitations} title="Обновить" aria-label="Обновить"><RefreshCcw size={18}/></button>}
      </SectionHeader>

      {typeof state?.fromProject === 'string' && <div className="desk-surface rounded-xl border border-[var(--border-color)] p-4">
        <button type="button" className="font-semibold hover:underline" onClick={() => navigate(-1)}>← К участникам проекта «{state.fromProject}»</button>
        <p className="mt-1 text-[var(--text-secondary)]">После регистрации вернитесь к участникам проекта и назначьте пользователю роль.</p>
      </div>}
      {/* ── Tabs  */}
      <div className="inv-tabs flex gap-1 border-b border-[var(--border-color)]">
        {[
          { id: 'send' as const, label: 'Новое приглашение', icon: Send },
          { id: 'history' as const, label: 'История', icon: History, count: totalItems },
        ].map(tab => (
          <button
            key={tab.id}
            aria-pressed={activeTab === tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-2 sm:px-5 py-3.5 rounded-t-xl text-base font-medium transition-all ${activeTab === tab.id
              ? 'bg-[var(--accent)]/50 text-white border-b-2 border-red-500'
              : 'text-[var(--text-primary)]/50 hover:text-[var(--text-primary)]/70 hover:bg-[var(--hover-1)]'
              }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className="ml-1 text-l px-2 py-0.5 rounded-full bg-[var(--hover-1)]">{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Content ── */}
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">

          {/* ═══ Вкладка «Отправить» ═══ */}
          {activeTab === 'send' && (
            <SendInvitationForm model={model} />
          )}

          {/* ═══ Вкладка «История» ═══ */}
          {activeTab === 'history' && (
            <div className="desk-surface bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] overflow-hidden">

              {/* Шапка + фильтры */}
              <div className="p-6 border-b border-[var(--border-color)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="text-xl font-bold text-[var(--text-primary)]">История приглашений</h2>
                  <div className="flex flex-wrap gap-1.5 bg-[var(--hover-1)] rounded-lg p-0.5">
                    {[
                      { id: 'all' as const, label: 'Все' },
                      { id: 'pending' as const, label: 'Ожидает' },
                      { id: 'used' as const, label: 'Принято' },
                      { id: 'expired' as const, label: 'Истекло' },
                    ].map(f => (
                      <button
                        key={f.id}
                        onClick={() => setStatusFilter(f.id)}
                        className={`px-3 py-1.5 rounded-md text-l font-medium transition-colors ${statusFilter === f.id
                          ? 'bg-[var(--accent)] text-white'
                          : 'text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60'
                          }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Список */}
              {loading ? (
                <div className="py-16 text-center">
                  <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin mx-auto" />
                </div>
              ) : filteredInvitations.length === 0 ? (
                <div className="py-16 text-center">
                  <Mail className="w-16 h-16 text-[var(--text-primary)]/10 mx-auto mb-4" />
                  <p className="text-base text-[var(--text-primary)]/40">
                    {statusFilter !== 'all' ? 'Нет приглашений с таким статусом' : 'Нет приглашений'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-color)]">
                  {filteredInvitations.map(inv => {
                    const status = getInvitationStatus(inv);
                    const roleMeta = getRoleMeta(inv.granted_roles?.[0] || inv.assigned_role);
                    const canRevoke = !inv.is_used && new Date(inv.expires_at) >= new Date();

                    return (
                      <div
                        key={inv.id}
                        className="px-6 py-5 hover:bg-[var(--hover-1)] transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          {/* Инфо */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <p className="text-base font-medium text-[var(--text-primary)] truncate">{inv.email}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {/* Роль */}
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-l font-medium bg-[var(--hover-1)] ${roleMeta?.color || 'text-[var(--text-primary)]/50'}`}>
                                {roleMeta?.icon || <User className="w-3.5 h-3.5" />}
                                {roleMeta?.label || inv.granted_roles?.[0] || inv.assigned_role}
                              </span>
                              {/* Статус */}
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-l font-medium ${status.cls}`}>
                                <status.Icon className="w-3.5 h-3.5" />
                                {status.label}
                              </span>
                              {/* Контрагент */}
                              {inv.counterparty_id && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-l bg-[var(--hover-1)] text-[var(--text-primary)]/40">
                                  <Building2 className="w-3 h-3" />
                                  {counterparties.find(c => c.id === inv.counterparty_id)?.name || '...'}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Даты + действия */}
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <div className="text-right">
                              <p className="text-l text-[var(--text-primary)]/40">{formatDateTime(inv.created_at)}</p>
                              <p className="text-[14px] text-[var(--text-primary)]/20 mt-0.5">
                                до {formatDate(inv.expires_at)}
                              </p>
                            </div>
                            {canRevoke && (
                              <button
                                onClick={() => setRevokeTarget(inv)}
                                className="p-2.5 rounded-xl bg-[var(--accent)]/30 hover:bg-[var(--accent)]/50 text-[var(--text-primary)]/40 hover:text-[var(--accent)] transition-colors"
                                title="Отозвать"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Пагинация */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-[var(--border-color)] flex items-center justify-between">
                  <span className="text-l text-[var(--text-primary)]/40">
                    Страница {page} из {totalPages}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-2 rounded-lg hover:bg-[var(--hover-1)] text-[var(--text-primary)]/40 disabled:opacity-20 transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="p-2 rounded-lg hover:bg-[var(--hover-1)] text-[var(--text-primary)]/40 disabled:opacity-20 transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Sidebar ── */}
        <InvitationSidebar model={model} />
      </div>
      {/* ── Модалка подтверждения отзыва ──────────────────────────────── */}
      {revokeTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !revoking && setRevokeTarget(null)}
          />
          <div
            className="relative w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
            style={{ boxShadow: 'var(--shadow-lg)' }}
          >
            {/* Иконка */}
            <div className="pt-8 flex justify-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/15
                              flex items-center justify-center">
                <Trash2 className="w-8 h-8 text-[var(--accent)]" />
              </div>
            </div>

            {/* Текст */}
            <div className="px-7 pt-5 pb-2 text-center">
              <h2 className="text-xl font-bold text-[var(--text-primary)] mb-3">Отозвать приглашение?</h2>
              <p className="text-base text-[var(--text-primary)]/60 leading-relaxed">
                Приглашение для{' '}
                <span className="text-[var(--text-primary)] font-semibold">{revokeTarget.email}</span>{' '}
                будет отменено. Пользователь больше не сможет зарегистрироваться по этой ссылке.
              </p>

              {/* Детали приглашения */}
              <div className="mt-4 p-3 rounded-xl bg-[var(--hover-1)] border border-[var(--border-color)]">
                <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                  {(() => {
                    const roleMeta = getRoleMeta(revokeTarget.granted_roles?.[0] || revokeTarget.assigned_role);
                    return (
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--hover-1)] font-medium ${roleMeta?.color || 'text-[var(--text-primary)]/50'}`}>
                        {roleMeta?.icon || <User className="w-3.5 h-3.5" />}
                        {roleMeta?.label || revokeTarget.granted_roles?.[0] || revokeTarget.assigned_role}
                      </span>
                    );
                  })()}
                  {revokeTarget.counterparty_id && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--hover-1)] text-[var(--text-primary)]/40">
                      <Building2 className="w-3 h-3" />
                      {counterparties.find(c => c.id === revokeTarget.counterparty_id)?.name || '...'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Кнопки */}
            <div className="flex gap-3 p-6">
              <button
                onClick={() => setRevokeTarget(null)}
                disabled={revoking}
                className="flex-1 px-4 py-3 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)]
                           text-[var(--text-primary)]/70 text-base font-medium transition-colors disabled:opacity-50"
              >
                Отмена
              </button>
              <button
                onClick={handleRevoke}
                disabled={revoking}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl
                           bg-[var(--accent)]/20 hover:bg-[var(--accent)]/30 border border-[var(--accent)]/30
                           text-[var(--accent)] text-base font-medium transition-all
                           disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {revoking
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <Trash2 className="w-4 h-4" />}
                {revoking ? 'Отзываем...' : 'Отозвать'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
